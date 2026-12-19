import fs from "node:fs/promises"
import path from "node:path"
import crypto from "node:crypto"
import { DB_FILE, DATA_DIR, THUMBS_DIR, VIDEOS_DIR } from "./config"
import { SHORT_MAX_SECONDS, type CommentDTO, type VideoDTO, type VideoStatus } from "@/lib/video-types"

export interface VideoRecord {
  id: string
  ownerUid: string
  ownerUsername: string
  title: string
  description: string
  category: string
  duration: number
  enableDonations: boolean
  allowDownload: boolean
  allowShare: boolean
  status: VideoStatus
  views: number
  createdAt: string
  fileSize: number
  mime: string | null
  thumbMime: string | null
  /** Réservée aux abonnés premium du créateur (effective seulement si son abonnement premium est activé). */
  premium?: boolean
}

/** Abonnement premium proposé par un créateur. */
export interface CreatorPlanRecord {
  uid: string
  enabled: boolean
  pricePi: number
  trialEnabled: boolean
  updatedAt: string
}

/** Accès premium d'un spectateur aux vidéos d'un créateur : essai gratuit ou période payée en Pi. */
export interface SubscriptionRecord {
  id: string
  viewerUid: string
  creatorUid: string
  kind: "trial" | "paid"
  startedAt: string
  expiresAt: string
  paymentId: string | null
  amount: number
}

export interface CommentRecord extends CommentDTO {}

export interface DonationRecord {
  paymentId: string
  txid: string
  fromUid: string
  amount: number
  videoId: string | null
  recipientUid: string | null
  message: string | null
  createdAt: string
}

export interface UserRecord {
  uid: string
  username: string
  bio: string
  createdAt: string
  /** Clé publique ECDH pour la messagerie chiffrée (la clé privée n'est JAMAIS envoyée au serveur). */
  publicKey: JsonWebKey | null
  keyUpdatedAt: string | null
}

export interface FollowRecord {
  followerUid: string
  followeeUid: string
  createdAt: string
}

export interface BlockRecord {
  blockerUid: string
  blockedUid: string
  createdAt: string
}

export interface ReactionRecord {
  targetType: "video" | "post"
  targetId: string
  uid: string
  type: string
  createdAt: string
}

export interface PostRecord {
  id: string
  kind: "post" | "prayer"
  authorUid: string
  authorUsername: string
  anonymous: boolean
  content: string
  createdAt: string
  answered: boolean
  testimony: string | null
}

export interface NotificationRecord {
  id: string
  uid: string // destinataire
  type: "follow" | "reaction" | "comment" | "donation" | "prayer"
  actorUid: string | null
  actorUsername: string
  targetType: "video" | "post" | "user" | null
  targetId: string | null
  text: string
  createdAt: string
  read: boolean
}

/** Message privé : le contenu (iv + ct) est chiffré de bout en bout ; le serveur ne peut pas le lire. */
export interface MessageRecord {
  id: string
  convKey: string
  fromUid: string
  toUid: string
  iv: string
  ct: string
  createdAt: string
  readAt: string | null
  ttlSeconds: number // 0 = ne disparaît pas ; sinon disparaît ttlSeconds après la lecture
  expiresAt: string | null
}

export interface ReportRecord {
  id: string
  reporterUid: string
  targetType: "video" | "post" | "comment" | "user"
  targetId: string
  reason: string
  createdAt: string
  status: "open" | "dismissed" | "actioned"
}

export interface Db {
  videos: VideoRecord[]
  /** Pour un commentaire, `videoId` désigne l'identifiant de la CIBLE (vidéo ou publication) : les UUID sont uniques. */
  comments: CommentRecord[]
  donations: DonationRecord[]
  users: UserRecord[]
  follows: FollowRecord[]
  blocks: BlockRecord[]
  reactions: ReactionRecord[]
  posts: PostRecord[]
  notifications: NotificationRecord[]
  messages: MessageRecord[]
  reports: ReportRecord[]
  plans: CreatorPlanRecord[]
  subscriptions: SubscriptionRecord[]
}

const emptyDb = (): Db => ({
  videos: [],
  comments: [],
  donations: [],
  users: [],
  follows: [],
  blocks: [],
  reactions: [],
  posts: [],
  notifications: [],
  messages: [],
  reports: [],
  plans: [],
  subscriptions: [],
})

export const ID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
export const newId = () => crypto.randomUUID()

export const videoFilePath = (id: string) => path.join(VIDEOS_DIR, `${id}.bin`)
export const thumbFilePath = (id: string) => path.join(THUMBS_DIR, `${id}.bin`)

async function ensureDirs() {
  await fs.mkdir(VIDEOS_DIR, { recursive: true })
  await fs.mkdir(THUMBS_DIR, { recursive: true })
}

/** Bases créées avant la couche sociale : on retrouve les utilisateurs d'après leurs vidéos et commentaires. */
function migrate(db: Db) {
  const known = new Set(db.users.map((u) => u.uid))
  const add = (uid: string, username: string, createdAt: string) => {
    if (!known.has(uid)) {
      known.add(uid)
      db.users.push({ uid, username, bio: "", createdAt, publicKey: null, keyUpdatedAt: null })
    }
  }
  for (const v of db.videos) add(v.ownerUid, v.ownerUsername, v.createdAt)
  for (const c of db.comments) add(c.authorUid, c.authorUsername, c.createdAt)
}

async function readFromDisk(): Promise<Db> {
  try {
    const raw = await fs.readFile(DB_FILE, "utf8")
    const db = { ...emptyDb(), ...(JSON.parse(raw) as Partial<Db>) }
    migrate(db)
    return db
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return emptyDb()
    throw err
  }
}

// Cache mémoire de la base (un seul processus serveur) : évite de relire/parser tout le fichier à chaque requête.
// Si une transaction échoue, on l'invalide pour ne jamais garder une modification partielle.
const cache = globalThis as unknown as { __symphoDb?: Db | null }

async function load(): Promise<Db> {
  if (!cache.__symphoDb) cache.__symphoDb = await readFromDisk()
  return cache.__symphoDb
}

async function save(db: Db) {
  await fs.mkdir(DATA_DIR, { recursive: true })
  const tmp = `${DB_FILE}.${process.pid}.tmp`
  await fs.writeFile(tmp, JSON.stringify(db), "utf8")
  await fs.rename(tmp, DB_FILE) // écriture atomique
}

// Toutes les opérations passent par une file unique : pas de lecture/écriture concurrente du fichier.
const g = globalThis as unknown as { __symphoChain?: Promise<unknown> }

export function transaction<T>(fn: (db: Db) => T | Promise<T>, write = false): Promise<T> {
  const previous = g.__symphoChain ?? Promise.resolve()
  const run = previous
    .catch(() => undefined)
    .then(async () => {
      await ensureDirs()
      const db = await load()
      try {
        const result = await fn(db)
        if (write) await save(db)
        return result
      } catch (err) {
        cache.__symphoDb = null // état possiblement modifié à moitié : on repart du disque
        throw err
      }
    })
  g.__symphoChain = run.catch(() => undefined)
  return run
}

export function toVideoDTO(v: VideoRecord, db: Db): VideoDTO {
  return {
    id: v.id,
    ownerUid: v.ownerUid,
    ownerUsername: v.ownerUsername,
    title: v.title,
    description: v.description,
    category: v.category,
    duration: v.duration,
    isShort: v.duration > 0 && v.duration < SHORT_MAX_SECONDS,
    enableDonations: v.enableDonations,
    allowDownload: v.allowDownload,
    allowShare: v.allowShare,
    premium: Boolean(v.premium),
    status: v.status,
    views: v.views,
    commentCount: db.comments.filter((c) => c.videoId === v.id).length,
    createdAt: v.createdAt,
    fileSize: v.fileSize,
    streamUrl: `/api/videos/${v.id}/stream`,
    thumbnailUrl: v.thumbMime ? `/api/videos/${v.id}/thumbnail?v=${encodeURIComponent(v.createdAt)}` : null,
  }
}

export const videoPartPath = (id: string) => `${videoFilePath(id)}.part`

export async function removeFiles(id: string) {
  await Promise.all([
    fs.rm(videoFilePath(id), { force: true }),
    fs.rm(videoPartPath(id), { force: true }),
    fs.rm(thumbFilePath(id), { force: true }),
  ])
}

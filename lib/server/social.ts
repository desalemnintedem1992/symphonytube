import { HttpError } from "./files"
import { newId, type Db, type MessageRecord, type PostRecord, type UserRecord } from "./store"
import { POST_REACTION_IDS, type MessageDTO, type PostDTO, type ReactionSummary, type UserDTO } from "@/lib/social-types"

export const convKey = (a: string, b: string) => [a, b].sort().join("|")

/** Crée l'utilisateur s'il n'existe pas, met à jour son pseudo Pi s'il a changé. À appeler dans une transaction d'écriture. */
export function ensureUser(db: Db, uid: string, username: string): UserRecord {
  let u = db.users.find((x) => x.uid === uid)
  if (!u) {
    u = { uid, username, bio: "", createdAt: new Date().toISOString(), publicKey: null, keyUpdatedAt: null }
    db.users.push(u)
  } else if (u.username !== username) {
    u.username = username
  }
  return u
}

export function requireUserRecord(db: Db, uid: string): UserRecord {
  const u = db.users.find((x) => x.uid === uid)
  if (!u) throw new HttpError("User not found", 404)
  return u
}

export const isBlocked = (db: Db, a: string, b: string) =>
  db.blocks.some((x) => (x.blockerUid === a && x.blockedUid === b) || (x.blockerUid === b && x.blockedUid === a))

export const hasBlocked = (db: Db, blocker: string, blocked: string) =>
  db.blocks.some((x) => x.blockerUid === blocker && x.blockedUid === blocked)

export function toUserDTO(db: Db, u: UserRecord, viewerUid: string | null): UserDTO {
  return {
    uid: u.uid,
    username: u.username,
    bio: u.bio,
    followers: db.follows.filter((f) => f.followeeUid === u.uid).length,
    following: db.follows.filter((f) => f.followerUid === u.uid).length,
    videos: db.videos.filter((v) => v.ownerUid === u.uid && v.status === "ready").length,
    isFollowing: viewerUid ? db.follows.some((f) => f.followerUid === viewerUid && f.followeeUid === u.uid) : false,
    followsMe: viewerUid ? db.follows.some((f) => f.followerUid === u.uid && f.followeeUid === viewerUid) : false,
    isBlocked: viewerUid ? hasBlocked(db, viewerUid, u.uid) : false,
    isMe: viewerUid === u.uid,
  }
}

export function reactionSummary(db: Db, targetType: "video" | "post", targetId: string, viewerUid: string | null): ReactionSummary {
  const counts: Record<string, number> = {}
  let mine: string | null = null
  for (const r of db.reactions) {
    if (r.targetType !== targetType || r.targetId !== targetId) continue
    counts[r.type] = (counts[r.type] ?? 0) + 1
    if (viewerUid && r.uid === viewerUid) mine = r.type
  }
  return { counts, mine }
}

export function toPostDTO(db: Db, p: PostRecord, viewerUid: string | null): PostDTO {
  const isMine = viewerUid === p.authorUid
  const hideAuthor = p.anonymous && !isMine
  return {
    id: p.id,
    kind: p.kind,
    authorUid: hideAuthor ? null : p.authorUid,
    authorUsername: hideAuthor ? "Anonyme" : p.authorUsername,
    anonymous: p.anonymous,
    content: p.content,
    createdAt: p.createdAt,
    commentCount: db.comments.filter((c) => c.videoId === p.id).length,
    reactions: reactionSummary(db, "post", p.id, viewerUid),
    answered: p.answered,
    testimony: p.testimony,
    isMine,
  }
}

export function toMessageDTO(m: MessageRecord): MessageDTO {
  return { id: m.id, fromUid: m.fromUid, toUid: m.toUid, iv: m.iv, ct: m.ct, createdAt: m.createdAt, readAt: m.readAt, expiresAt: m.expiresAt }
}

/** Supprime les messages dont le minuteur est écoulé. Renvoie true si la base a changé. */
export function purgeExpiredMessages(db: Db, now = Date.now()): boolean {
  const before = db.messages.length
  db.messages = db.messages.filter((m) => !m.expiresAt || new Date(m.expiresAt).getTime() > now)
  return db.messages.length !== before
}

/** Ajoute une notification (jamais pour soi-même, sans doublon identique des dernières 24 h). */
export function notify(
  db: Db,
  n: { uid: string; type: "follow" | "reaction" | "comment" | "donation" | "prayer"; actorUid: string | null; actorUsername: string; targetType: "video" | "post" | "user" | null; targetId: string | null; text: string },
) {
  if (n.actorUid && n.actorUid === n.uid) return
  const dayAgo = Date.now() - 24 * 3600 * 1000
  const dup = db.notifications.some(
    (x) => x.uid === n.uid && x.type === n.type && x.actorUid === n.actorUid && x.targetId === n.targetId && n.type !== "comment" && n.type !== "donation" && new Date(x.createdAt).getTime() > dayAgo,
  )
  if (dup) return
  db.notifications.push({ id: newId(), ...n, createdAt: new Date().toISOString(), read: false })
  // garde-fou : 200 notifications max par personne
  const mine = db.notifications.filter((x) => x.uid === n.uid)
  if (mine.length > 200) {
    const drop = new Set(mine.slice(0, mine.length - 200).map((x) => x.id))
    db.notifications = db.notifications.filter((x) => !drop.has(x.id))
  }
}

export const allowedReactionsFor = (kind: "video" | "post" | "prayer"): readonly string[] =>
  kind === "prayer" ? ["pray"] : POST_REACTION_IDS

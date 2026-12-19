import crypto from "node:crypto"
import { SUBSCRIPTION_DAYS, TRIAL_DAYS, type AccessDTO, type PlanDTO } from "@/lib/premium-shared"
import type { CreatorPlanRecord, Db, SubscriptionRecord, VideoRecord } from "./store"

const DAY_MS = 24 * 3600 * 1000
const STREAM_TOKEN_TTL_MS = 6 * 3600 * 1000

export const addDays = (from: number, days: number) => new Date(from + days * DAY_MS).toISOString()

export const getPlan = (db: Db, uid: string): CreatorPlanRecord | undefined => db.plans.find((p) => p.uid === uid)

export function toPlanDTO(db: Db, creatorUid: string): PlanDTO {
  const plan = getPlan(db, creatorUid)
  const username = db.users.find((u) => u.uid === creatorUid)?.username ?? ""
  return {
    creatorUid,
    creatorUsername: username,
    enabled: Boolean(plan?.enabled),
    pricePi: plan?.pricePi ?? 0,
    trialEnabled: Boolean(plan?.enabled && plan.trialEnabled),
    trialDays: TRIAL_DAYS,
    subscriptionDays: SUBSCRIPTION_DAYS,
  }
}

/** Accès en cours (essai ou payé) du spectateur chez ce créateur : celui qui expire le plus tard. */
export function activeSubscription(db: Db, viewerUid: string, creatorUid: string, now = Date.now()): SubscriptionRecord | null {
  let best: SubscriptionRecord | null = null
  for (const s of db.subscriptions) {
    if (s.viewerUid !== viewerUid || s.creatorUid !== creatorUid) continue
    if (new Date(s.expiresAt).getTime() <= now) continue
    if (!best || s.expiresAt > best.expiresAt) best = s
  }
  return best
}

export const hasUsedTrial = (db: Db, viewerUid: string, creatorUid: string) =>
  db.subscriptions.some((s) => s.viewerUid === viewerUid && s.creatorUid === creatorUid && s.kind === "trial")

/** Une vidéo est verrouillée si elle est marquée premium ET que l'abonnement premium du créateur est actif. */
export const needsPremium = (db: Db, v: VideoRecord) => Boolean(v.premium && getPlan(db, v.ownerUid)?.enabled)

// --- Jeton de lecture signé (la balise <video> ne peut pas envoyer d'en-tête Authorization) ---

const fallbackSecret = crypto.randomBytes(32).toString("hex")
const secret = () => process.env.STREAM_SECRET || process.env.PI_API_KEY || fallbackSecret

const sign = (payload: string) => crypto.createHmac("sha256", secret()).update(payload).digest("base64url")

export function signStreamToken(videoId: string, uid: string, now = Date.now()): string {
  const exp = now + STREAM_TOKEN_TTL_MS
  return `${uid}.${exp}.${sign(`${videoId}.${uid}.${exp}`)}`
}

export function verifyStreamToken(token: string | null, videoId: string, now = Date.now()): boolean {
  if (!token) return false
  const [uid, exp, sig, ...rest] = token.split(".")
  if (!uid || !exp || !sig || rest.length) return false
  if (!Number.isFinite(Number(exp)) || Number(exp) < now) return false
  const expected = sign(`${videoId}.${uid}.${exp}`)
  const a = Buffer.from(sig)
  const b = Buffer.from(expected)
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}

/** Calcule l'accès d'un spectateur à une vidéo (la transaction appelante doit être en cours). */
export function computeAccess(db: Db, v: VideoRecord, viewerUid: string | null, now = Date.now()): AccessDTO {
  const base = `/api/videos/${v.id}/stream`
  if (!needsPremium(db, v)) {
    return { allowed: true, reason: "free", expiresAt: null, streamUrl: base, plan: null, trialAvailable: false }
  }
  const plan = toPlanDTO(db, v.ownerUid)
  const withToken = (uid: string) => `${base}?t=${encodeURIComponent(signStreamToken(v.id, uid, now))}`

  if (viewerUid && viewerUid === v.ownerUid) {
    return { allowed: true, reason: "owner", expiresAt: null, streamUrl: withToken(viewerUid), plan, trialAvailable: false }
  }
  const sub = viewerUid ? activeSubscription(db, viewerUid, v.ownerUid, now) : null
  if (viewerUid && sub) {
    return {
      allowed: true,
      reason: sub.kind,
      expiresAt: sub.expiresAt,
      streamUrl: withToken(viewerUid),
      plan,
      trialAvailable: false,
    }
  }
  return {
    allowed: false,
    reason: "locked",
    expiresAt: null,
    streamUrl: null,
    plan,
    trialAvailable: Boolean(viewerUid && plan.trialEnabled && !hasUsedTrial(db, viewerUid, v.ownerUid)),
  }
}

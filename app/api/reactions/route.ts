import { NextResponse } from "next/server"
import { errorResponse, optionalPiUser, verifyPiUser } from "@/lib/pi-server"
import { HttpError } from "@/lib/server/files"
import { allowedReactionsFor, ensureUser, isBlocked, notify, reactionSummary } from "@/lib/server/social"
import { ID_RE, transaction } from "@/lib/server/store"
import { jsonBody } from "@/lib/server/route-utils"
import { rateLimit } from "@/lib/server/ratelimit"
import { REACTIONS } from "@/lib/social-types"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

function parseTarget(type: unknown, id: unknown): { targetType: "video" | "post"; targetId: string } {
  if ((type !== "video" && type !== "post") || typeof id !== "string" || !ID_RE.test(id)) throw new HttpError("Invalid target", 400)
  return { targetType: type, targetId: id }
}

export async function GET(request: Request) {
  try {
    const url = new URL(request.url)
    const { targetType, targetId } = parseTarget(url.searchParams.get("targetType"), url.searchParams.get("targetId"))
    const viewer = await optionalPiUser(request).catch(() => null)
    const reactions = await transaction((db) => reactionSummary(db, targetType, targetId, viewer?.uid ?? null))
    return NextResponse.json({ reactions })
  } catch (error) {
    return errorResponse(error)
  }
}

// Réagir : même réaction = la retirer ; autre réaction = la remplacer.
export async function POST(request: Request) {
  try {
    const user = await verifyPiUser(request)
    const body = await jsonBody(request)
    const { targetType, targetId } = parseTarget(body.targetType, body.targetId)
    const type = typeof body.type === "string" ? body.type : ""
    rateLimit(`react:${user.uid}`, 120, 60 * 1000)

    const reactions = await transaction((db) => {
      ensureUser(db, user.uid, user.username)

      let ownerUid: string
      let kind: "video" | "post" | "prayer"
      if (targetType === "video") {
        const v = db.videos.find((x) => x.id === targetId && x.status === "ready")
        if (!v) throw new HttpError("Video not found", 404)
        ownerUid = v.ownerUid
        kind = "video"
      } else {
        const p = db.posts.find((x) => x.id === targetId)
        if (!p) throw new HttpError("Post not found", 404)
        ownerUid = p.authorUid
        kind = p.kind
      }
      if (!allowedReactionsFor(kind).includes(type)) throw new HttpError("Reaction not allowed here", 400)
      if (isBlocked(db, user.uid, ownerUid)) throw new HttpError("Action not allowed", 403)

      const existing = db.reactions.find((r) => r.targetType === targetType && r.targetId === targetId && r.uid === user.uid)
      if (existing && existing.type === type) {
        db.reactions = db.reactions.filter((r) => r !== existing)
      } else {
        if (existing) db.reactions = db.reactions.filter((r) => r !== existing)
        db.reactions.push({ targetType, targetId, uid: user.uid, type, createdAt: new Date().toISOString() })
        const emoji = type === "pray" ? "🙏" : (REACTIONS.find((r) => r.id === type)?.emoji ?? "")
        notify(db, {
          uid: ownerUid,
          type: type === "pray" ? "prayer" : "reaction",
          actorUid: user.uid,
          actorUsername: user.username,
          targetType,
          targetId,
          text: type === "pray" ? "prie pour vous 🙏" : `a réagi ${emoji} à votre ${targetType === "video" ? "vidéo" : "publication"}`,
        })
      }
      return reactionSummary(db, targetType, targetId, user.uid)
    }, true)
    return NextResponse.json({ reactions })
  } catch (error) {
    return errorResponse(error)
  }
}

import { NextResponse } from "next/server"
import { errorResponse, verifyPiUser } from "@/lib/pi-server"
import { LIMITS } from "@/lib/server/config"
import { HttpError } from "@/lib/server/files"
import { ID_RE, newId, transaction, type CommentRecord } from "@/lib/server/store"
import { ensureUser, isBlocked, notify } from "@/lib/server/social"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

type Ctx = { params: Promise<{ id: string }> }

export async function GET(_request: Request, ctx: Ctx) {
  try {
    const { id } = await ctx.params
    if (!ID_RE.test(id)) throw new HttpError("Video not found", 404)
    const comments = await transaction((db) => {
      if (!db.videos.some((v) => v.id === id && v.status === "ready")) throw new HttpError("Video not found", 404)
      return db.comments
        .filter((c) => c.videoId === id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 200)
    })
    return NextResponse.json({ comments })
  } catch (error) {
    return errorResponse(error)
  }
}

// Anti-spam : 1 commentaire / 5 s par utilisateur (mémoire du serveur).
const lastPost = new Map<string, number>()

export async function POST(request: Request, ctx: Ctx) {
  try {
    const { id } = await ctx.params
    if (!ID_RE.test(id)) throw new HttpError("Video not found", 404)
    const user = await verifyPiUser(request)

    const body = (await request.json().catch(() => null)) as { content?: unknown } | null
    const content = typeof body?.content === "string" ? body.content.trim() : ""
    if (!content || content.length > LIMITS.COMMENT) {
      throw new HttpError(`Comment must be 1-${LIMITS.COMMENT} characters`, 400)
    }

    const now = Date.now()
    if (now - (lastPost.get(user.uid) ?? 0) < 5000) throw new HttpError("Please wait a few seconds", 429)
    lastPost.set(user.uid, now)

    const comment = await transaction((db) => {
      ensureUser(db, user.uid, user.username)
      const video = db.videos.find((v) => v.id === id && v.status === "ready")
      if (!video) throw new HttpError("Video not found", 404)
      if (isBlocked(db, user.uid, video.ownerUid)) throw new HttpError("Action not allowed", 403)
      const record: CommentRecord = {
        id: newId(),
        videoId: id,
        authorUid: user.uid,
        authorUsername: user.username,
        content,
        createdAt: new Date().toISOString(),
      }
      db.comments.push(record)
      notify(db, { uid: video.ownerUid, type: "comment", actorUid: user.uid, actorUsername: user.username, targetType: "video", targetId: id, text: `a commenté « ${video.title.slice(0, 40)} »` })
      return record
    }, true)
    return NextResponse.json({ comment }, { status: 201 })
  } catch (error) {
    return errorResponse(error)
  }
}

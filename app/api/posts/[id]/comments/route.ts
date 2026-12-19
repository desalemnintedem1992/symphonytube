import { NextResponse } from "next/server"
import { errorResponse, optionalPiUser, verifyPiUser } from "@/lib/pi-server"
import { HttpError } from "@/lib/server/files"
import { ensureUser, isBlocked, notify } from "@/lib/server/social"
import { ID_RE, newId, transaction, type CommentRecord } from "@/lib/server/store"
import { jsonBody, text } from "@/lib/server/route-utils"
import { rateLimit } from "@/lib/server/ratelimit"
import { LIMITS } from "@/lib/server/config"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

type Ctx = { params: Promise<{ id: string }> }

export async function GET(request: Request, ctx: Ctx) {
  try {
    const { id } = await ctx.params
    if (!ID_RE.test(id)) throw new HttpError("Post not found", 404)
    const viewer = await optionalPiUser(request).catch(() => null)
    const comments = await transaction((db) => {
      const post = db.posts.find((p) => p.id === id)
      if (!post) throw new HttpError("Post not found", 404)
      const hideAuthor = post.anonymous && viewer?.uid !== post.authorUid
      return db.comments
        .filter((c) => c.videoId === id && !(viewer && isBlocked(db, viewer.uid, c.authorUid)))
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
        .slice(-200)
        // Si l'auteur d'une prière anonyme répond lui-même, on ne révèle pas que c'est lui.
        .map((c) => (hideAuthor && c.authorUid === post.authorUid ? { ...c, authorUid: "anonymous", authorUsername: "Anonyme" } : c))
    })
    return NextResponse.json({ comments })
  } catch (error) {
    return errorResponse(error)
  }
}

export async function POST(request: Request, ctx: Ctx) {
  try {
    const { id } = await ctx.params
    if (!ID_RE.test(id)) throw new HttpError("Post not found", 404)
    const user = await verifyPiUser(request)
    const content = text(await jsonBody(request), "content", 1, LIMITS.COMMENT)
    rateLimit(`comment:${user.uid}`, 20, 5 * 60 * 1000, "Vous commentez trop vite")

    const comment = await transaction((db) => {
      ensureUser(db, user.uid, user.username)
      const post = db.posts.find((p) => p.id === id)
      if (!post) throw new HttpError("Post not found", 404)
      if (isBlocked(db, user.uid, post.authorUid)) throw new HttpError("Action not allowed", 403)
      const rec: CommentRecord = { id: newId(), videoId: id, authorUid: user.uid, authorUsername: user.username, content, createdAt: new Date().toISOString() }
      db.comments.push(rec)
      notify(db, { uid: post.authorUid, type: "comment", actorUid: user.uid, actorUsername: user.username, targetType: "post", targetId: id, text: "a commenté votre publication" })
      return rec
    }, true)
    return NextResponse.json({ comment }, { status: 201 })
  } catch (error) {
    return errorResponse(error)
  }
}

import { NextResponse } from "next/server"
import { errorResponse, verifyPiUser } from "@/lib/pi-server"
import { HttpError } from "@/lib/server/files"
import { ID_RE, transaction } from "@/lib/server/store"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function DELETE(request: Request, ctx: { params: Promise<{ id: string; commentId: string }> }) {
  try {
    const { id, commentId } = await ctx.params
    if (!ID_RE.test(id) || !ID_RE.test(commentId)) throw new HttpError("Not found", 404)
    const user = await verifyPiUser(request)
    await transaction((db) => {
      const c = db.comments.find((x) => x.id === commentId && x.videoId === id)
      if (!c) throw new HttpError("Comment not found", 404)
      const post = db.posts.find((p) => p.id === id)
      if (c.authorUid !== user.uid && post?.authorUid !== user.uid) throw new HttpError("Forbidden", 403)
      db.comments = db.comments.filter((x) => x.id !== commentId)
    }, true)
    return NextResponse.json({ deleted: true })
  } catch (error) {
    return errorResponse(error)
  }
}

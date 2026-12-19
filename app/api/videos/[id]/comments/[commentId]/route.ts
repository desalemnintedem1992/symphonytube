import { NextResponse } from "next/server"
import { errorResponse, verifyPiUser } from "@/lib/pi-server"
import { HttpError } from "@/lib/server/files"
import { ID_RE, transaction } from "@/lib/server/store"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

// Suppression : l'auteur du commentaire ou le propriétaire de la vidéo.
export async function DELETE(request: Request, ctx: { params: Promise<{ id: string; commentId: string }> }) {
  try {
    const { id, commentId } = await ctx.params
    if (!ID_RE.test(id) || !ID_RE.test(commentId)) throw new HttpError("Not found", 404)
    const user = await verifyPiUser(request)

    await transaction((db) => {
      const comment = db.comments.find((c) => c.id === commentId && c.videoId === id)
      if (!comment) throw new HttpError("Comment not found", 404)
      const video = db.videos.find((v) => v.id === id)
      if (comment.authorUid !== user.uid && video?.ownerUid !== user.uid) throw new HttpError("Forbidden", 403)
      db.comments = db.comments.filter((c) => c.id !== commentId)
    }, true)
    return NextResponse.json({ deleted: true })
  } catch (error) {
    return errorResponse(error)
  }
}

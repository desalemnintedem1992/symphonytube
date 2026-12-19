import { NextResponse } from "next/server"
import { errorResponse, verifyPiUser } from "@/lib/pi-server"
import { HttpError } from "@/lib/server/files"
import { ID_RE, transaction } from "@/lib/server/store"
import { checkUid } from "@/lib/server/route-utils"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

// « Supprimer pour tous » : seul l'expéditeur peut retirer son message (il disparaît des deux côtés).
export async function DELETE(request: Request, ctx: { params: Promise<{ uid: string; messageId: string }> }) {
  try {
    const { uid, messageId } = await ctx.params
    checkUid(uid)
    if (!ID_RE.test(messageId)) throw new HttpError("Message not found", 404)
    const me = await verifyPiUser(request)
    await transaction((db) => {
      const m = db.messages.find((x) => x.id === messageId)
      if (!m || (m.fromUid !== me.uid && m.toUid !== me.uid)) throw new HttpError("Message not found", 404)
      if (m.fromUid !== me.uid) throw new HttpError("Only the sender can delete a message", 403)
      db.messages = db.messages.filter((x) => x.id !== messageId)
    }, true)
    return NextResponse.json({ deleted: true })
  } catch (error) {
    return errorResponse(error)
  }
}

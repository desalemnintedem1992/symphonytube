import { NextResponse } from "next/server"
import { errorResponse, verifyPiUser } from "@/lib/pi-server"
import { convKey } from "@/lib/server/social"
import { transaction } from "@/lib/server/store"
import { checkUid } from "@/lib/server/route-utils"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

// Marque comme lus les messages reçus de ce correspondant. Les messages éphémères commencent alors leur compte à rebours.
export async function POST(request: Request, ctx: { params: Promise<{ uid: string }> }) {
  try {
    const peerUid = checkUid((await ctx.params).uid)
    const me = await verifyPiUser(request)
    const marked = await transaction((db) => {
      const key = convKey(me.uid, peerUid)
      const now = Date.now()
      let count = 0
      for (const m of db.messages) {
        if (m.convKey !== key || m.toUid !== me.uid || m.readAt) continue
        m.readAt = new Date(now).toISOString()
        if (m.ttlSeconds > 0) m.expiresAt = new Date(now + m.ttlSeconds * 1000).toISOString()
        count++
      }
      return count
    }, true)
    return NextResponse.json({ marked })
  } catch (error) {
    return errorResponse(error)
  }
}

import { NextResponse } from "next/server"
import { errorResponse, verifyPiUser } from "@/lib/pi-server"
import { hasBlocked, purgeExpiredMessages, toMessageDTO } from "@/lib/server/social"
import { transaction } from "@/lib/server/store"
import type { ConversationDTO } from "@/lib/social-types"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

// Liste des conversations : le serveur ne fournit que des messages CHIFFRÉS (aperçus déchiffrés sur l'appareil).
export async function GET(request: Request) {
  try {
    const user = await verifyPiUser(request)
    const conversations = await transaction((db): ConversationDTO[] => {
      purgeExpiredMessages(db)
      const byPeer = new Map<string, typeof db.messages>()
      for (const m of db.messages) {
        if (m.fromUid !== user.uid && m.toUid !== user.uid) continue
        const peer = m.fromUid === user.uid ? m.toUid : m.fromUid
        if (hasBlocked(db, user.uid, peer)) continue
        byPeer.set(peer, [...(byPeer.get(peer) ?? []), m])
      }
      const out: ConversationDTO[] = []
      for (const [peerUid, msgs] of byPeer) {
        const peer = db.users.find((u) => u.uid === peerUid)
        if (!peer) continue
        msgs.sort((a, b) => a.createdAt.localeCompare(b.createdAt))
        out.push({
          peer: { uid: peer.uid, username: peer.username },
          last: toMessageDTO(msgs[msgs.length - 1]),
          unread: msgs.filter((m) => m.toUid === user.uid && !m.readAt).length,
        })
      }
      return out.sort((a, b) => b.last.createdAt.localeCompare(a.last.createdAt))
    }, true)
    return NextResponse.json({ conversations })
  } catch (error) {
    return errorResponse(error)
  }
}

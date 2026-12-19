import { NextResponse } from "next/server"
import { errorResponse, verifyPiUser } from "@/lib/pi-server"
import { transaction } from "@/lib/server/store"
import type { BadgesDTO } from "@/lib/social-types"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET(request: Request) {
  try {
    const user = await verifyPiUser(request)
    const badges = await transaction((db): BadgesDTO => {
      const now = Date.now()
      return {
        notifications: db.notifications.filter((n) => n.uid === user.uid && !n.read).length,
        messages: db.messages.filter(
          (m) => m.toUid === user.uid && !m.readAt && (!m.expiresAt || new Date(m.expiresAt).getTime() > now),
        ).length,
      }
    })
    return NextResponse.json({ badges })
  } catch (error) {
    return errorResponse(error)
  }
}

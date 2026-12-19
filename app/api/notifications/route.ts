import { NextResponse } from "next/server"
import { errorResponse, verifyPiUser } from "@/lib/pi-server"
import { transaction } from "@/lib/server/store"
import type { NotificationDTO } from "@/lib/social-types"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET(request: Request) {
  try {
    const user = await verifyPiUser(request)
    const notifications = await transaction((db): NotificationDTO[] =>
      db.notifications
        .filter((n) => n.uid === user.uid)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 100)
        .map(({ uid: _uid, ...n }) => n),
    )
    return NextResponse.json({ notifications })
  } catch (error) {
    return errorResponse(error)
  }
}

// Tout marquer comme lu
export async function POST(request: Request) {
  try {
    const user = await verifyPiUser(request)
    await transaction((db) => {
      for (const n of db.notifications) if (n.uid === user.uid) n.read = true
    }, true)
    return NextResponse.json({ ok: true })
  } catch (error) {
    return errorResponse(error)
  }
}

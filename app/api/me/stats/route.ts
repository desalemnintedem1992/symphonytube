import { NextResponse } from "next/server"
import { errorResponse, verifyPiUser } from "@/lib/pi-server"
import { transaction } from "@/lib/server/store"
import type { MyStatsDTO } from "@/lib/video-types"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET(request: Request) {
  try {
    const user = await verifyPiUser(request)
    const stats = await transaction((db): MyStatsDTO => {
      const mine = db.videos.filter((v) => v.ownerUid === user.uid && v.status === "ready")
      const received = db.donations.filter((d) => d.recipientUid === user.uid)
      return {
        videos: mine.length,
        views: mine.reduce((sum, v) => sum + v.views, 0),
        donationsPi: Math.round(received.reduce((sum, d) => sum + d.amount, 0) * 1e6) / 1e6,
        donationsCount: received.length,
      }
    })
    return NextResponse.json({ stats })
  } catch (error) {
    return errorResponse(error)
  }
}

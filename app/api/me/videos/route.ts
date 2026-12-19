import { NextResponse } from "next/server"
import { errorResponse, verifyPiUser } from "@/lib/pi-server"
import { toVideoDTO, transaction } from "@/lib/server/store"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

// Toutes les vidéos de l'utilisateur connecté, y compris celles en cours d'envoi.
export async function GET(request: Request) {
  try {
    const user = await verifyPiUser(request)
    const videos = await transaction((db) =>
      db.videos
        .filter((v) => v.ownerUid === user.uid)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map((v) => toVideoDTO(v, db)),
    )
    return NextResponse.json({ videos })
  } catch (error) {
    return errorResponse(error)
  }
}

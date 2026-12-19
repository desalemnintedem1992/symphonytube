import { NextResponse } from "next/server"
import { errorResponse } from "@/lib/pi-server"
import { HttpError } from "@/lib/server/files"
import { transaction } from "@/lib/server/store"
import type { ChannelDTO } from "@/lib/video-types"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

// Une chaîne = un utilisateur Pi (identifiant = uid Pi). Les infos sont déduites de ses vidéos publiées.
export async function GET(_request: Request, ctx: { params: Promise<{ uid: string }> }) {
  try {
    const { uid } = await ctx.params
    if (!uid || uid.length > 100) throw new HttpError("Channel not found", 404)

    const channel = await transaction((db): ChannelDTO => {
      const vids = db.videos.filter((v) => v.ownerUid === uid && v.status === "ready")
      const sorted = [...vids].sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      return {
        uid,
        username: sorted.length ? sorted[sorted.length - 1].ownerUsername : null,
        videoCount: vids.length,
        totalViews: vids.reduce((sum, v) => sum + v.views, 0),
        createdAt: sorted.length ? sorted[0].createdAt : null,
      }
    })
    return NextResponse.json({ channel })
  } catch (error) {
    return errorResponse(error)
  }
}

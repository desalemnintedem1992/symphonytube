import { NextResponse } from "next/server"
import { errorResponse, optionalPiUser } from "@/lib/pi-server"
import { HttpError } from "@/lib/server/files"
import { computeAccess } from "@/lib/server/premium"
import { ID_RE, transaction } from "@/lib/server/store"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

// Dit si le spectateur peut lire la vidéo et, si oui, donne l'URL de lecture (avec jeton signé pour le premium).
export async function GET(request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params
    if (!ID_RE.test(id)) throw new HttpError("Video not found", 404)
    const viewer = await optionalPiUser(request).catch(() => null)

    const access = await transaction((db) => {
      const v = db.videos.find((x) => x.id === id)
      if (!v || (v.status !== "ready" && v.ownerUid !== viewer?.uid)) throw new HttpError("Video not found", 404)
      return computeAccess(db, v, viewer?.uid ?? null)
    })
    return NextResponse.json({ access })
  } catch (error) {
    return errorResponse(error)
  }
}

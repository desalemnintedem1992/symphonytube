import { NextResponse } from "next/server"
import { errorResponse, optionalPiUser, verifyPiUser } from "@/lib/pi-server"
import { HttpError } from "@/lib/server/files"
import { getPlan } from "@/lib/server/premium"
import { ID_RE, removeFiles, toVideoDTO, transaction } from "@/lib/server/store"
import { parseVideoInput } from "@/lib/server/validate"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

type Ctx = { params: Promise<{ id: string }> }

async function readId(ctx: Ctx) {
  const { id } = await ctx.params
  if (!ID_RE.test(id)) throw new HttpError("Video not found", 404)
  return id
}

// Une vidéo prête est publique ; une vidéo en cours d'envoi n'est visible que par son propriétaire.
export async function GET(request: Request, ctx: Ctx) {
  try {
    const id = await readId(ctx)
    const user = await optionalPiUser(request).catch(() => null)

    const video = await transaction((db) => {
      const v = db.videos.find((x) => x.id === id)
      if (!v) throw new HttpError("Video not found", 404)
      if (v.status !== "ready" && v.ownerUid !== user?.uid) throw new HttpError("Video not found", 404)
      return toVideoDTO(v, db)
    })
    return NextResponse.json({ video })
  } catch (error) {
    return errorResponse(error)
  }
}

export async function PATCH(request: Request, ctx: Ctx) {
  try {
    const id = await readId(ctx)
    const user = await verifyPiUser(request)
    const patch = parseVideoInput(await request.json().catch(() => null), true)
    delete patch.duration // la durée est fixée à l'envoi

    const video = await transaction((db) => {
      const v = db.videos.find((x) => x.id === id)
      if (!v) throw new HttpError("Video not found", 404)
      if (v.ownerUid !== user.uid) throw new HttpError("Forbidden", 403)
      if (patch.premium && !getPlan(db, user.uid)?.enabled) {
        throw new HttpError("Activez d'abord votre abonnement premium (Réglages > Abonnement premium).", 400)
      }
      Object.assign(v, patch)
      return toVideoDTO(v, db)
    }, true)
    return NextResponse.json({ video })
  } catch (error) {
    return errorResponse(error)
  }
}

export async function DELETE(request: Request, ctx: Ctx) {
  try {
    const id = await readId(ctx)
    const user = await verifyPiUser(request)

    await transaction((db) => {
      const v = db.videos.find((x) => x.id === id)
      if (!v) throw new HttpError("Video not found", 404)
      if (v.ownerUid !== user.uid) throw new HttpError("Forbidden", 403)
      db.videos = db.videos.filter((x) => x.id !== id)
      db.comments = db.comments.filter((c) => c.videoId !== id)
    }, true)
    await removeFiles(id)
    return NextResponse.json({ deleted: true })
  } catch (error) {
    return errorResponse(error)
  }
}

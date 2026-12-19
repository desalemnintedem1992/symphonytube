import { NextResponse } from "next/server"
import { errorResponse, verifyPiUser } from "@/lib/pi-server"
import { MAX_THUMBNAIL_BYTES } from "@/lib/server/config"
import { HttpError, saveRequestBody, serveFile, sniffImage } from "@/lib/server/files"
import { ID_RE, thumbFilePath, transaction } from "@/lib/server/store"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

type Ctx = { params: Promise<{ id: string }> }

export async function GET(request: Request, ctx: Ctx) {
  try {
    const { id } = await ctx.params
    if (!ID_RE.test(id)) throw new HttpError("Not found", 404)
    const mime = await transaction((db) => db.videos.find((v) => v.id === id)?.thumbMime ?? null)
    if (!mime) throw new HttpError("Not found", 404)
    return await serveFile(request, thumbFilePath(id), mime)
  } catch (error) {
    return errorResponse(error)
  }
}

export async function PUT(request: Request, ctx: Ctx) {
  try {
    const { id } = await ctx.params
    if (!ID_RE.test(id)) throw new HttpError("Video not found", 404)
    const user = await verifyPiUser(request)

    await transaction((db) => {
      const v = db.videos.find((x) => x.id === id)
      if (!v) throw new HttpError("Video not found", 404)
      if (v.ownerUid !== user.uid) throw new HttpError("Forbidden", 403)
    })

    const saved = await saveRequestBody(request, thumbFilePath(id), { maxBytes: MAX_THUMBNAIL_BYTES, sniff: sniffImage })

    await transaction((db) => {
      const v = db.videos.find((x) => x.id === id)
      if (!v) throw new HttpError("Video not found", 404)
      v.thumbMime = saved.kind
    }, true)

    return NextResponse.json({ ok: true })
  } catch (error) {
    return errorResponse(error)
  }
}

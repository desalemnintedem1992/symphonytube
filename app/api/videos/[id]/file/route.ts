import fs from "node:fs/promises"
import { NextResponse } from "next/server"
import { errorResponse, verifyPiUser } from "@/lib/pi-server"
import { MAX_CHUNK_BYTES, MAX_VIDEO_BYTES } from "@/lib/server/config"
import { HttpError, saveRequestBody, sniffVideo } from "@/lib/server/files"
import { ID_RE, toVideoDTO, transaction, videoFilePath, videoPartPath } from "@/lib/server/store"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

async function assertUploadable(id: string, uid: string) {
  await transaction((db) => {
    const v = db.videos.find((x) => x.id === id)
    if (!v) throw new HttpError("Video not found", 404)
    if (v.ownerUid !== uid) throw new HttpError("Forbidden", 403)
    if (v.status !== "uploading") throw new HttpError("Video already uploaded", 409)
  })
}

async function markReady(id: string, bytes: number, kind: string) {
  return transaction((db) => {
    const v = db.videos.find((x) => x.id === id)
    if (!v) throw new HttpError("Video not found", 404) // supprimée pendant l'envoi
    v.status = "ready"
    v.fileSize = bytes
    v.mime = kind
    return toVideoDTO(v, db)
  }, true)
}

/**
 * Étape 2 : envoi du fichier vidéo.
 *  - Mode par morceaux (recommandé) : PUT ?offset=N&total=T avec un petit morceau en corps. Les morceaux sont ajoutés
 *    dans l'ordre ; si l'offset ne correspond pas à ce que le serveur a reçu, réponse 409 { expected }.
 *    Le dernier morceau finalise la vidéo. Fonctionne derrière les proxys qui limitent la taille des requêtes.
 *  - Mode simple (sans offset) : tout le fichier en un seul corps, écrit en flux.
 */
export async function PUT(request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params
    if (!ID_RE.test(id)) throw new HttpError("Video not found", 404)
    const user = await verifyPiUser(request)
    await assertUploadable(id, user.uid)

    const params = new URL(request.url).searchParams
    if (params.get("offset") === null) {
      const saved = await saveRequestBody(request, videoFilePath(id), { maxBytes: MAX_VIDEO_BYTES, sniff: sniffVideo })
      return NextResponse.json({ done: true, video: await markReady(id, saved.bytes, saved.kind) })
    }

    const offset = Number(params.get("offset"))
    const total = Number(params.get("total"))
    if (!Number.isInteger(offset) || !Number.isInteger(total) || offset < 0 || total <= 0 || offset >= total) {
      throw new HttpError("Invalid chunk position", 400)
    }
    if (total > MAX_VIDEO_BYTES) throw new HttpError("File too large", 413)

    const chunk = Buffer.from(await request.arrayBuffer())
    if (chunk.length === 0) throw new HttpError("Empty chunk", 400)
    if (chunk.length > MAX_CHUNK_BYTES) throw new HttpError("Chunk too large", 413)
    if (offset + chunk.length > total) throw new HttpError("Chunk exceeds declared size", 400)

    const part = videoPartPath(id)
    let received = 0
    try {
      received = (await fs.stat(part)).size
    } catch {
      received = 0
    }

    if (offset === 0) {
      if (!sniffVideo(chunk.subarray(0, 64))) throw new HttpError("Format non pris en charge (MP4, MOV ou WebM)", 415)
      await fs.writeFile(part, chunk)
    } else {
      if (received !== offset) {
        return NextResponse.json({ error: "Offset mismatch", expected: received }, { status: 409 })
      }
      await fs.appendFile(part, chunk)
    }

    const next = offset + chunk.length
    if (next < total) return NextResponse.json({ done: false, next })

    // Dernier morceau : contrôle de la taille réelle et du type, puis publication.
    const size = (await fs.stat(part)).size
    if (size !== total) {
      await fs.rm(part, { force: true })
      throw new HttpError("Upload incomplete, please retry", 400)
    }
    const handle = await fs.open(part, "r")
    let head: Buffer
    try {
      head = Buffer.alloc(64)
      const { bytesRead } = await handle.read(head, 0, 64, 0)
      head = head.subarray(0, bytesRead)
    } finally {
      await handle.close()
    }
    const kind = sniffVideo(head)
    if (!kind) {
      await fs.rm(part, { force: true })
      throw new HttpError("Format non pris en charge (MP4, MOV ou WebM)", 415)
    }
    await fs.rename(part, videoFilePath(id))
    return NextResponse.json({ done: true, video: await markReady(id, size, kind) })
  } catch (error) {
    return errorResponse(error)
  }
}

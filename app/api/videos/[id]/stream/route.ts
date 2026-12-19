import { errorResponse } from "@/lib/pi-server"
import { HttpError, serveFile } from "@/lib/server/files"
import { needsPremium, verifyStreamToken } from "@/lib/server/premium"
import { ID_RE, transaction, videoFilePath } from "@/lib/server/store"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

// Lecture en streaming avec prise en charge des requêtes Range (seek, reprise, lecture progressive).
export async function GET(request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params
    if (!ID_RE.test(id)) throw new HttpError("Video not found", 404)

    const meta = await transaction((db) => {
      const v = db.videos.find((x) => x.id === id)
      if (!v || v.status !== "ready" || !v.mime) return null
      return { mime: v.mime, allowDownload: v.allowDownload, title: v.title, locked: needsPremium(db, v) }
    })
    if (!meta) throw new HttpError("Video not found", 404)

    const params = new URL(request.url).searchParams
    const wantsDownload = params.get("download") === "1"
    const extra: Record<string, string> = {}
    if (meta.locked) {
      if (!verifyStreamToken(params.get("t"), id)) throw new HttpError("Premium content: subscription required", 402)
      extra["Cache-Control"] = "private, max-age=300"
    }
    if (wantsDownload) {
      if (!meta.allowDownload) throw new HttpError("Download is disabled for this video", 403)
      const ext = meta.mime === "video/webm" ? "webm" : meta.mime === "video/quicktime" ? "mov" : "mp4"
      const safeName = meta.title.replace(/[^\p{L}\p{N}\- _]/gu, "").trim().slice(0, 80) || "video"
      extra["Content-Disposition"] = `attachment; filename*=UTF-8''${encodeURIComponent(`${safeName}.${ext}`)}`
    }

    return await serveFile(request, videoFilePath(id), meta.mime, extra)
  } catch (error) {
    return errorResponse(error)
  }
}

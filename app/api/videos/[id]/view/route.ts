import { NextResponse } from "next/server"
import { errorResponse } from "@/lib/pi-server"
import { HttpError } from "@/lib/server/files"
import { ID_RE, transaction } from "@/lib/server/store"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

// Anti-abus simple : une vue par client et par vidéo toutes les 30 minutes (mémoire du serveur).
const seen = new Map<string, number>()
const WINDOW_MS = 30 * 60 * 1000

export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params
    if (!ID_RE.test(id)) throw new HttpError("Video not found", 404)

    const client = `${request.headers.get("x-forwarded-for") ?? "local"}|${request.headers.get("user-agent") ?? ""}|${id}`
    const now = Date.now()
    const last = seen.get(client)
    if (last && now - last < WINDOW_MS) return NextResponse.json({ counted: false })
    if (seen.size > 20_000) seen.clear()
    seen.set(client, now)

    const views = await transaction((db) => {
      const v = db.videos.find((x) => x.id === id && x.status === "ready")
      if (!v) throw new HttpError("Video not found", 404)
      v.views += 1
      return v.views
    }, true)
    return NextResponse.json({ counted: true, views })
  } catch (error) {
    return errorResponse(error)
  }
}

import { NextResponse } from "next/server"
import { errorResponse, optionalPiUser, verifyPiUser } from "@/lib/pi-server"
import { ensureUser, isBlocked } from "@/lib/server/social"
import { getPlan } from "@/lib/server/premium"
import { LIMITS } from "@/lib/server/config"
import { HttpError, } from "@/lib/server/files"
import { newId, removeFiles, toVideoDTO, transaction, type VideoRecord } from "@/lib/server/store"
import { parseVideoInput, type VideoInput } from "@/lib/server/validate"
import { CATEGORY_IDS, SHORT_MAX_SECONDS } from "@/lib/video-types"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

// Liste publique des vidéos prêtes. Filtres : q, owner, category, short=1, sort=recent|views, limit, offset
export async function GET(request: Request) {
  try {
    const url = new URL(request.url)
    const q = (url.searchParams.get("q") ?? "").trim().toLowerCase().slice(0, 100)
    const owner = url.searchParams.get("owner")
    const category = url.searchParams.get("category")
    const short = url.searchParams.get("short")
    const sort = url.searchParams.get("sort") === "views" ? "views" : "recent"
    const limit = Math.min(Math.max(Number(url.searchParams.get("limit")) || 30, 1), 100)
    const offset = Math.max(Number(url.searchParams.get("offset")) || 0, 0)
    const followingOnly = url.searchParams.get("following") === "1"
    const viewer = await optionalPiUser(request).catch(() => null)
    if (followingOnly && !viewer) throw new HttpError("Authentication required", 401)

    const videos = await transaction((db) => {
      let list = db.videos.filter((v) => v.status === "ready")
      if (viewer) list = list.filter((v) => !isBlocked(db, viewer.uid, v.ownerUid))
      if (followingOnly) {
        const followed = new Set(db.follows.filter((f) => f.followerUid === viewer!.uid).map((f) => f.followeeUid))
        list = list.filter((v) => followed.has(v.ownerUid))
      }
      if (owner) list = list.filter((v) => v.ownerUid === owner)
      if (category && CATEGORY_IDS.includes(category)) list = list.filter((v) => v.category === category)
      if (short === "1") list = list.filter((v) => v.duration > 0 && v.duration < SHORT_MAX_SECONDS)
      if (q) {
        list = list.filter((v) =>
          [v.title, v.description, v.ownerUsername].some((field) => field.toLowerCase().includes(q)),
        )
      }
      list.sort((a, b) =>
        sort === "views" ? b.views - a.views || b.createdAt.localeCompare(a.createdAt) : b.createdAt.localeCompare(a.createdAt),
      )
      return list.slice(offset, offset + limit).map((v) => toVideoDTO(v, db))
    })

    return NextResponse.json({ videos })
  } catch (error) {
    return errorResponse(error)
  }
}

// Création de la fiche vidéo (étape 1). Le fichier est ensuite envoyé via PUT /api/videos/[id]/file.
export async function POST(request: Request) {
  try {
    const user = await verifyPiUser(request)
    const body = await request.json().catch(() => null)
    const input = parseVideoInput(body) as VideoInput

    const { video, staleIds } = await transaction((db) => {
      const now = Date.now()

      // Nettoyage des envois abandonnés
      const stale = db.videos.filter(
        (v) => v.status === "uploading" && now - new Date(v.createdAt).getTime() > LIMITS.STALE_UPLOAD_MS,
      )
      if (stale.length) db.videos = db.videos.filter((v) => !stale.includes(v))

      ensureUser(db, user.uid, user.username)
      const pending = db.videos.filter((v) => v.ownerUid === user.uid && v.status === "uploading").length
      if (pending >= LIMITS.MAX_PENDING_UPLOADS_PER_USER) {
        throw new HttpError("Too many uploads in progress. Please wait or cancel one.", 429)
      }

      if (input.premium && !getPlan(db, user.uid)?.enabled) {
        throw new HttpError("Activez d'abord votre abonnement premium (Réglages > Abonnement premium).", 400)
      }

      const record: VideoRecord = {
        id: newId(),
        ownerUid: user.uid,
        ownerUsername: user.username,
        title: input.title,
        description: input.description,
        category: input.category,
        duration: input.duration,
        enableDonations: input.enableDonations,
        allowDownload: input.allowDownload,
        allowShare: input.allowShare,
        premium: input.premium,
        status: "uploading",
        views: 0,
        createdAt: new Date().toISOString(),
        fileSize: 0,
        mime: null,
        thumbMime: null,
      }
      db.videos.push(record)
      return { video: toVideoDTO(record, db), staleIds: stale.map((s) => s.id) }
    }, true)

    await Promise.all(staleIds.map(removeFiles))
    return NextResponse.json({ video }, { status: 201 })
  } catch (error) {
    return errorResponse(error)
  }
}

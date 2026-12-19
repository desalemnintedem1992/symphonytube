import { NextResponse } from "next/server"
import { errorResponse, verifyPiUser } from "@/lib/pi-server"
import { HttpError } from "@/lib/server/files"
import { ID_RE, removeFiles, transaction } from "@/lib/server/store"
import { adminUids, jsonBody } from "@/lib/server/route-utils"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

// Modération : réservée aux uid Pi listés dans ADMIN_PI_UIDS (vérifiés côté serveur).
async function requireAdmin(request: Request) {
  const user = await verifyPiUser(request)
  if (!adminUids().includes(user.uid)) throw new HttpError("Forbidden", 403)
  return user
}

export async function GET(request: Request) {
  try {
    await requireAdmin(request)
    const reports = await transaction((db) =>
      db.reports
        .filter((r) => r.status === "open")
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map((r) => {
          const reporter = db.users.find((u) => u.uid === r.reporterUid)?.username ?? "?"
          let excerpt = ""
          if (r.targetType === "video") excerpt = db.videos.find((v) => v.id === r.targetId)?.title ?? "(supprimée)"
          if (r.targetType === "post") excerpt = db.posts.find((p) => p.id === r.targetId)?.content.slice(0, 140) ?? "(supprimée)"
          if (r.targetType === "comment") excerpt = db.comments.find((c) => c.id === r.targetId)?.content.slice(0, 140) ?? "(supprimé)"
          if (r.targetType === "user") excerpt = db.users.find((u) => u.uid === r.targetId)?.username ?? "(inconnu)"
          return { ...r, reporter, excerpt }
        }),
    )
    return NextResponse.json({ reports })
  } catch (error) {
    return errorResponse(error)
  }
}

// action: "dismiss" (rejeter) ou "takedown" (supprimer le contenu signalé)
export async function POST(request: Request) {
  try {
    await requireAdmin(request)
    const body = await jsonBody(request)
    const reportId = typeof body.reportId === "string" ? body.reportId : ""
    const action = body.action
    if (!ID_RE.test(reportId) || (action !== "dismiss" && action !== "takedown")) throw new HttpError("Invalid request", 400)

    const removedVideoId = await transaction((db) => {
      const r = db.reports.find((x) => x.id === reportId)
      if (!r) throw new HttpError("Report not found", 404)
      let videoId: string | null = null
      if (action === "takedown") {
        if (r.targetType === "video") {
          db.videos = db.videos.filter((v) => v.id !== r.targetId)
          db.comments = db.comments.filter((c) => c.videoId !== r.targetId)
          db.reactions = db.reactions.filter((x) => !(x.targetType === "video" && x.targetId === r.targetId))
          videoId = r.targetId
        } else if (r.targetType === "post") {
          db.posts = db.posts.filter((p) => p.id !== r.targetId)
          db.comments = db.comments.filter((c) => c.videoId !== r.targetId)
          db.reactions = db.reactions.filter((x) => !(x.targetType === "post" && x.targetId === r.targetId))
        } else if (r.targetType === "comment") {
          db.comments = db.comments.filter((c) => c.id !== r.targetId)
        }
        // Pour un utilisateur : pas de suppression automatique (décision humaine, voir README).
      }
      r.status = action === "dismiss" ? "dismissed" : "actioned"
      return videoId
    }, true)
    if (removedVideoId) await removeFiles(removedVideoId)
    return NextResponse.json({ ok: true })
  } catch (error) {
    return errorResponse(error)
  }
}

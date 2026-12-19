import { NextResponse } from "next/server"
import { errorResponse, verifyPiUser } from "@/lib/pi-server"
import { HttpError } from "@/lib/server/files"
import { ID_RE, newId, transaction } from "@/lib/server/store"
import { checkUid, jsonBody, text } from "@/lib/server/route-utils"
import { rateLimit } from "@/lib/server/ratelimit"
import { LIMITS_SOCIAL } from "@/lib/social-types"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

// Signalement d'un contenu ou d'un utilisateur. (Les messages privés étant chiffrés, on signale la PERSONNE.)
export async function POST(request: Request) {
  try {
    const me = await verifyPiUser(request)
    const body = await jsonBody(request)
    const targetType = body.targetType
    if (targetType !== "video" && targetType !== "post" && targetType !== "comment" && targetType !== "user") throw new HttpError("Invalid target", 400)
    const targetId = typeof body.targetId === "string" ? body.targetId : ""
    if (targetType === "user" ? checkUid(targetId) === "" : !ID_RE.test(targetId)) throw new HttpError("Invalid target", 400)
    const reason = text(body, "reason", 3, LIMITS_SOCIAL.REPORT_REASON)
    rateLimit(`report:${me.uid}`, 10, 60 * 60 * 1000, "Trop de signalements, merci de patienter")

    await transaction((db) => {
      const exists =
        targetType === "video" ? db.videos.some((v) => v.id === targetId)
        : targetType === "post" ? db.posts.some((p) => p.id === targetId)
        : targetType === "comment" ? db.comments.some((c) => c.id === targetId)
        : db.users.some((u) => u.uid === targetId)
      if (!exists) throw new HttpError("Target not found", 404)
      db.reports.push({ id: newId(), reporterUid: me.uid, targetType, targetId, reason, createdAt: new Date().toISOString(), status: "open" })
    }, true)
    return NextResponse.json({ ok: true }, { status: 201 })
  } catch (error) {
    return errorResponse(error)
  }
}

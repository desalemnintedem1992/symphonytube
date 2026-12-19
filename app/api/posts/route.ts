import { NextResponse } from "next/server"
import { errorResponse, optionalPiUser, verifyPiUser } from "@/lib/pi-server"
import { ensureUser, isBlocked, toPostDTO } from "@/lib/server/social"
import { newId, transaction, type PostRecord } from "@/lib/server/store"
import { jsonBody, text } from "@/lib/server/route-utils"
import { rateLimit } from "@/lib/server/ratelimit"
import { HttpError } from "@/lib/server/files"
import { LIMITS_SOCIAL } from "@/lib/social-types"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

// Fil public. Filtres : kind=post|prayer, following=1 (abonnements, connexion requise), author=<uid>, before=<ISO>, limit
export async function GET(request: Request) {
  try {
    const viewer = await optionalPiUser(request).catch(() => null)
    const url = new URL(request.url)
    const kind = url.searchParams.get("kind")
    const author = url.searchParams.get("author")
    const following = url.searchParams.get("following") === "1"
    const before = url.searchParams.get("before")
    const limit = Math.min(Math.max(Number(url.searchParams.get("limit")) || 20, 1), 50)
    if (following && !viewer) throw new HttpError("Authentication required", 401)

    const posts = await transaction((db) => {
      const followed = new Set(db.follows.filter((f) => f.followerUid === viewer?.uid).map((f) => f.followeeUid))
      let list = db.posts.filter((p) => {
        if (kind === "post" || kind === "prayer") if (p.kind !== kind) return false
        if (author && p.authorUid !== author) return false
        // Une prière anonyme n'apparaît pas dans le profil de son auteur, sauf pour lui-même.
        if (author && p.anonymous && p.authorUid !== viewer?.uid) return false
        // Une prière anonyme ne doit JAMAIS apparaître dans le fil des abonnements : ce serait révéler son auteur.
        if (following && (p.anonymous || !followed.has(p.authorUid))) return false
        if (before && p.createdAt >= before) return false
        if (viewer && isBlocked(db, viewer.uid, p.authorUid)) return false
        return true
      })
      list = list.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, limit)
      return list.map((p) => toPostDTO(db, p, viewer?.uid ?? null))
    })
    return NextResponse.json({ posts })
  } catch (error) {
    return errorResponse(error)
  }
}

export async function POST(request: Request) {
  try {
    const user = await verifyPiUser(request)
    const body = await jsonBody(request)
    const kind = body.kind === "prayer" ? "prayer" : "post"
    const content = text(body, "content", 1, kind === "prayer" ? LIMITS_SOCIAL.PRAYER : LIMITS_SOCIAL.POST)
    const anonymous = kind === "prayer" && body.anonymous === true
    rateLimit(`post:${user.uid}`, 10, 10 * 60 * 1000, "Vous publiez trop vite, patientez un instant")

    const post = await transaction((db) => {
      ensureUser(db, user.uid, user.username)
      const rec: PostRecord = {
        id: newId(),
        kind,
        authorUid: user.uid,
        authorUsername: user.username,
        anonymous,
        content,
        createdAt: new Date().toISOString(),
        answered: false,
        testimony: null,
      }
      db.posts.push(rec)
      return toPostDTO(db, rec, user.uid)
    }, true)
    return NextResponse.json({ post }, { status: 201 })
  } catch (error) {
    return errorResponse(error)
  }
}

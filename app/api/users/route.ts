import { NextResponse } from "next/server"
import { errorResponse, optionalPiUser } from "@/lib/pi-server"
import { isBlocked, toUserDTO } from "@/lib/server/social"
import { transaction } from "@/lib/server/store"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

// Recherche de personnes (pseudo) ; sans recherche : suggestions (les plus suivis / actifs).
export async function GET(request: Request) {
  try {
    const viewer = await optionalPiUser(request).catch(() => null)
    const url = new URL(request.url)
    const q = (url.searchParams.get("q") ?? "").trim().toLowerCase().slice(0, 50)
    const limit = Math.min(Math.max(Number(url.searchParams.get("limit")) || 20, 1), 50)

    const users = await transaction((db) => {
      let list = db.users.filter((u) => u.uid !== viewer?.uid)
      if (viewer) list = list.filter((u) => !isBlocked(db, viewer.uid, u.uid))
      if (q) list = list.filter((u) => u.username.toLowerCase().includes(q))
      return list
        .map((u) => toUserDTO(db, u, viewer?.uid ?? null))
        .sort((a, b) => b.followers - a.followers || b.videos - a.videos || a.username.localeCompare(b.username))
        .slice(0, limit)
    })
    return NextResponse.json({ users })
  } catch (error) {
    return errorResponse(error)
  }
}

import { NextResponse } from "next/server"
import { errorResponse, optionalPiUser } from "@/lib/pi-server"
import { requireUserRecord, toUserDTO } from "@/lib/server/social"
import { transaction } from "@/lib/server/store"
import { checkUid } from "@/lib/server/route-utils"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET(request: Request, ctx: { params: Promise<{ uid: string }> }) {
  try {
    const uid = checkUid((await ctx.params).uid)
    const viewer = await optionalPiUser(request).catch(() => null)
    const user = await transaction((db) => toUserDTO(db, requireUserRecord(db, uid), viewer?.uid ?? null))
    return NextResponse.json({ user })
  } catch (error) {
    return errorResponse(error)
  }
}

import { NextResponse } from "next/server"
import { errorResponse, verifyPiUser } from "@/lib/pi-server"
import { requireUserRecord } from "@/lib/server/social"
import { transaction } from "@/lib/server/store"
import { checkUid } from "@/lib/server/route-utils"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

// Clé publique d'un correspondant (nécessaire pour chiffrer un message qui lui est destiné).
export async function GET(request: Request, ctx: { params: Promise<{ uid: string }> }) {
  try {
    const uid = checkUid((await ctx.params).uid)
    await verifyPiUser(request)
    const publicKey = await transaction((db) => requireUserRecord(db, uid).publicKey)
    return NextResponse.json({ publicKey })
  } catch (error) {
    return errorResponse(error)
  }
}

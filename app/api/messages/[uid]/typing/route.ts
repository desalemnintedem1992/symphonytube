import { NextResponse } from "next/server"
import { errorResponse, verifyPiUser } from "@/lib/pi-server"
import { checkUid } from "@/lib/server/route-utils"
import { setTyping } from "@/lib/server/typing"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function PUT(request: Request, ctx: { params: Promise<{ uid: string }> }) {
  try {
    const peerUid = checkUid((await ctx.params).uid)
    const me = await verifyPiUser(request)
    setTyping(me.uid, peerUid)
    return NextResponse.json({ ok: true })
  } catch (error) {
    return errorResponse(error)
  }
}

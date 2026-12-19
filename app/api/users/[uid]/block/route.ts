import { NextResponse } from "next/server"
import { errorResponse, verifyPiUser } from "@/lib/pi-server"
import { HttpError } from "@/lib/server/files"
import { ensureUser, requireUserRecord, toUserDTO } from "@/lib/server/social"
import { transaction } from "@/lib/server/store"
import { checkUid } from "@/lib/server/route-utils"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

type Ctx = { params: Promise<{ uid: string }> }

// Bloquer : plus de messages dans les deux sens, abonnements supprimés, contenu masqué.
export async function POST(request: Request, ctx: Ctx) {
  try {
    const target = checkUid((await ctx.params).uid)
    const me = await verifyPiUser(request)
    if (target === me.uid) throw new HttpError("You cannot block yourself", 400)

    const user = await transaction((db) => {
      ensureUser(db, me.uid, me.username)
      const rec = requireUserRecord(db, target)
      if (!db.blocks.some((b) => b.blockerUid === me.uid && b.blockedUid === target)) {
        db.blocks.push({ blockerUid: me.uid, blockedUid: target, createdAt: new Date().toISOString() })
      }
      db.follows = db.follows.filter(
        (f) => !((f.followerUid === me.uid && f.followeeUid === target) || (f.followerUid === target && f.followeeUid === me.uid)),
      )
      return toUserDTO(db, rec, me.uid)
    }, true)
    return NextResponse.json({ user })
  } catch (error) {
    return errorResponse(error)
  }
}

export async function DELETE(request: Request, ctx: Ctx) {
  try {
    const target = checkUid((await ctx.params).uid)
    const me = await verifyPiUser(request)
    const user = await transaction((db) => {
      const rec = requireUserRecord(db, target)
      db.blocks = db.blocks.filter((b) => !(b.blockerUid === me.uid && b.blockedUid === target))
      return toUserDTO(db, rec, me.uid)
    }, true)
    return NextResponse.json({ user })
  } catch (error) {
    return errorResponse(error)
  }
}

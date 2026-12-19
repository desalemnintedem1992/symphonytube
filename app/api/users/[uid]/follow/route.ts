import { NextResponse } from "next/server"
import { errorResponse, verifyPiUser } from "@/lib/pi-server"
import { HttpError } from "@/lib/server/files"
import { ensureUser, isBlocked, notify, requireUserRecord, toUserDTO } from "@/lib/server/social"
import { transaction } from "@/lib/server/store"
import { checkUid } from "@/lib/server/route-utils"
import { rateLimit } from "@/lib/server/ratelimit"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

type Ctx = { params: Promise<{ uid: string }> }

export async function POST(request: Request, ctx: Ctx) {
  try {
    const target = checkUid((await ctx.params).uid)
    const me = await verifyPiUser(request)
    if (target === me.uid) throw new HttpError("You cannot follow yourself", 400)
    rateLimit(`follow:${me.uid}`, 60, 60 * 60 * 1000)

    const user = await transaction((db) => {
      ensureUser(db, me.uid, me.username)
      const rec = requireUserRecord(db, target)
      if (isBlocked(db, me.uid, target)) throw new HttpError("Action not allowed", 403)
      if (!db.follows.some((f) => f.followerUid === me.uid && f.followeeUid === target)) {
        db.follows.push({ followerUid: me.uid, followeeUid: target, createdAt: new Date().toISOString() })
        notify(db, { uid: target, type: "follow", actorUid: me.uid, actorUsername: me.username, targetType: "user", targetId: me.uid, text: "s'est abonné(e) à vous" })
      }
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
      db.follows = db.follows.filter((f) => !(f.followerUid === me.uid && f.followeeUid === target))
      return toUserDTO(db, rec, me.uid)
    }, true)
    return NextResponse.json({ user })
  } catch (error) {
    return errorResponse(error)
  }
}

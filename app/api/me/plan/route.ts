import { NextResponse } from "next/server"
import { errorResponse, verifyPiUser } from "@/lib/pi-server"
import { PLAN_LIMITS, type OwnPlanDTO } from "@/lib/premium-shared"
import { HttpError } from "@/lib/server/files"
import { toPlanDTO } from "@/lib/server/premium"
import { jsonBody } from "@/lib/server/route-utils"
import { ensureUser } from "@/lib/server/social"
import { transaction, type Db } from "@/lib/server/store"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

function ownPlan(db: Db, uid: string): OwnPlanDTO {
  const now = Date.now()
  const live = db.subscriptions.filter((s) => s.creatorUid === uid && new Date(s.expiresAt).getTime() > now)
  return {
    ...toPlanDTO(db, uid),
    activeSubscribers: new Set(live.filter((s) => s.kind === "paid").map((s) => s.viewerUid)).size,
    activeTrials: new Set(live.filter((s) => s.kind === "trial").map((s) => s.viewerUid)).size,
  }
}

export async function GET(request: Request) {
  try {
    const user = await verifyPiUser(request)
    const plan = await transaction((db) => ownPlan(db, user.uid))
    return NextResponse.json({ plan })
  } catch (error) {
    return errorResponse(error)
  }
}

// Le créateur active/désactive son abonnement premium, fixe le prix (π / 30 jours) et l'essai gratuit de 7 jours.
export async function PUT(request: Request) {
  try {
    const user = await verifyPiUser(request)
    const body = await jsonBody(request)
    if (typeof body.enabled !== "boolean" || typeof body.trialEnabled !== "boolean") {
      throw new HttpError("Invalid plan", 400)
    }
    const price = Math.round(Number(body.pricePi) * 100) / 100
    if (body.enabled && (!Number.isFinite(price) || price < PLAN_LIMITS.MIN || price > PLAN_LIMITS.MAX)) {
      throw new HttpError(`Le prix doit être entre ${PLAN_LIMITS.MIN} et ${PLAN_LIMITS.MAX} π`, 400)
    }

    const plan = await transaction((db) => {
      ensureUser(db, user.uid, user.username)
      const existing = db.plans.find((p) => p.uid === user.uid)
      const record = {
        uid: user.uid,
        enabled: body.enabled as boolean,
        pricePi: Number.isFinite(price) && price > 0 ? price : (existing?.pricePi ?? PLAN_LIMITS.MIN),
        trialEnabled: body.trialEnabled as boolean,
        updatedAt: new Date().toISOString(),
      }
      if (existing) Object.assign(existing, record)
      else db.plans.push(record)
      return ownPlan(db, user.uid)
    }, true)
    return NextResponse.json({ plan })
  } catch (error) {
    return errorResponse(error)
  }
}

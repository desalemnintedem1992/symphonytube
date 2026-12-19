import { NextResponse } from "next/server"
import { errorResponse, verifyPiUser } from "@/lib/pi-server"
import { TRIAL_DAYS } from "@/lib/premium-shared"
import { HttpError } from "@/lib/server/files"
import { activeSubscription, addDays, getPlan, hasUsedTrial } from "@/lib/server/premium"
import { checkUid } from "@/lib/server/route-utils"
import { ensureUser } from "@/lib/server/social"
import { newId, transaction } from "@/lib/server/store"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

// Démarre l'essai gratuit (7 jours, une seule fois par spectateur et par créateur).
export async function POST(request: Request, ctx: { params: Promise<{ uid: string }> }) {
  try {
    const creatorUid = checkUid((await ctx.params).uid)
    const user = await verifyPiUser(request)
    if (user.uid === creatorUid) throw new HttpError("Vous êtes le créateur", 400)

    const subscription = await transaction((db) => {
      const plan = getPlan(db, creatorUid)
      if (!plan?.enabled || !plan.trialEnabled) throw new HttpError("Ce créateur ne propose pas d'essai gratuit", 400)
      ensureUser(db, user.uid, user.username)
      const current = activeSubscription(db, user.uid, creatorUid)
      if (current) return current
      if (hasUsedTrial(db, user.uid, creatorUid)) throw new HttpError("Vous avez déjà utilisé l'essai gratuit de ce créateur", 409)

      const now = Date.now()
      const record = {
        id: newId(),
        viewerUid: user.uid,
        creatorUid,
        kind: "trial" as const,
        startedAt: new Date(now).toISOString(),
        expiresAt: addDays(now, TRIAL_DAYS),
        paymentId: null,
        amount: 0,
      }
      db.subscriptions.push(record)
      return record
    }, true)

    return NextResponse.json({ subscription: { kind: subscription.kind, expiresAt: subscription.expiresAt } })
  } catch (error) {
    return errorResponse(error)
  }
}

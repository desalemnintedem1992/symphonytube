import { NextResponse } from "next/server"
import { errorResponse, optionalPiUser } from "@/lib/pi-server"
import { activeSubscription, hasUsedTrial, toPlanDTO } from "@/lib/server/premium"
import { checkUid } from "@/lib/server/route-utils"
import { transaction } from "@/lib/server/store"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

// Abonnement premium d'un créateur + situation du spectateur connecté (essai disponible, accès en cours).
export async function GET(request: Request, ctx: { params: Promise<{ uid: string }> }) {
  try {
    const uid = checkUid((await ctx.params).uid)
    const viewer = await optionalPiUser(request).catch(() => null)
    const data = await transaction((db) => {
      const plan = toPlanDTO(db, uid)
      const sub = viewer ? activeSubscription(db, viewer.uid, uid) : null
      return {
        plan,
        subscription: sub ? { kind: sub.kind, expiresAt: sub.expiresAt } : null,
        trialAvailable: Boolean(viewer && viewer.uid !== uid && plan.trialEnabled && !hasUsedTrial(db, viewer.uid, uid)),
      }
    })
    return NextResponse.json(data)
  } catch (error) {
    return errorResponse(error)
  }
}

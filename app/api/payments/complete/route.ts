import { NextResponse } from "next/server"
import { completePayment, errorResponse, getPayment, PiServerError, readJsonBody, stringField, verifyPiUser } from "@/lib/pi-server"
import { DONATION_PAYMENT_TYPE } from "@/lib/pi-payments-shared"
import { SUBSCRIPTION_DAYS, SUBSCRIPTION_PAYMENT_TYPE } from "@/lib/premium-shared"
import { activeSubscription, addDays } from "@/lib/server/premium"
import { UID_RE } from "@/lib/server/route-utils"
import { ID_RE, newId, transaction } from "@/lib/server/store"
import { ensureUser, notify } from "@/lib/server/social"

export const dynamic = "force-dynamic"

// Appelée par onReadyForServerCompletion : on confirme la transaction puis on clôture le paiement.
export async function POST(request: Request) {
  try {
    const user = await verifyPiUser(request)
    const body = await readJsonBody(request)
    const paymentId = stringField(body, "paymentId")
    const txid = stringField(body, "txid", 300)

    const payment = await getPayment(paymentId)
    if (payment.user_uid !== user.uid) throw new PiServerError("Payment does not belong to this user", 403)
    if (!payment.status.developer_approved) throw new PiServerError("Payment was not approved", 409)
    if (payment.transaction?.txid && payment.transaction.txid !== txid) {
      throw new PiServerError("Transaction id mismatch", 409)
    }

    const meta = payment.metadata ?? {}
    const type = meta.type
    if (type !== DONATION_PAYMENT_TYPE && type !== SUBSCRIPTION_PAYMENT_TYPE) {
      throw new PiServerError("Unsupported payment type", 400)
    }

    if (!payment.status.developer_completed) await completePayment(paymentId, txid)

    if (type === SUBSCRIPTION_PAYMENT_TYPE) {
      // Abonnement premium : 30 jours à partir de maintenant (ou de la fin de l'accès en cours). Idempotent par paymentId.
      const creatorUid = typeof meta.creatorUid === "string" && UID_RE.test(meta.creatorUid) ? meta.creatorUid : null
      if (!creatorUid) throw new PiServerError("Invalid creator", 400)
      const subscription = await transaction((db) => {
        const existing = db.subscriptions.find((s) => s.paymentId === paymentId)
        if (existing) return existing
        ensureUser(db, user.uid, user.username)
        const now = Date.now()
        const current = activeSubscription(db, user.uid, creatorUid, now)
        const start = current ? Math.max(now, new Date(current.expiresAt).getTime()) : now
        const record = {
          id: newId(),
          viewerUid: user.uid,
          creatorUid,
          kind: "paid" as const,
          startedAt: new Date(now).toISOString(),
          expiresAt: addDays(start, SUBSCRIPTION_DAYS),
          paymentId,
          amount: payment.amount,
        }
        db.subscriptions.push(record)
        notify(db, {
          uid: creatorUid,
          type: "donation",
          actorUid: user.uid,
          actorUsername: user.username,
          targetType: "user",
          targetId: user.uid,
          text: `s'est abonné(e) à votre premium (${payment.amount}π)`,
        })
        return record
      }, true)
      return NextResponse.json({ completed: true, subscription: { kind: subscription.kind, expiresAt: subscription.expiresAt } })
    }

    // Don : enregistrement idempotent (le même paymentId n'est compté qu'une fois).
    const videoId = typeof meta.videoId === "string" && ID_RE.test(meta.videoId) ? meta.videoId : null
    const message = typeof meta.message === "string" ? meta.message.slice(0, 200) : null
    await transaction((db) => {
      if (db.donations.some((d) => d.paymentId === paymentId)) return
      const video = videoId ? db.videos.find((v) => v.id === videoId) : undefined
      db.donations.push({
        paymentId,
        txid,
        fromUid: user.uid,
        amount: payment.amount,
        videoId,
        recipientUid: video?.ownerUid ?? null,
        message,
        createdAt: new Date().toISOString(),
      })
      if (video) {
        notify(db, { uid: video.ownerUid, type: "donation", actorUid: user.uid, actorUsername: user.username, targetType: "video", targetId: video.id, text: `a fait un don de ${payment.amount}π pour « ${video.title.slice(0, 40)} »` })
      }
    }, true)

    return NextResponse.json({ completed: true })
  } catch (error) {
    return errorResponse(error)
  }
}

import { NextResponse } from "next/server"
import { approvePayment, errorResponse, getPayment, PiServerError, readStringField, verifyPiUser } from "@/lib/pi-server"
import { DONATION_LIMITS, DONATION_PAYMENT_TYPE } from "@/lib/pi-payments-shared"
import { SUBSCRIPTION_PAYMENT_TYPE } from "@/lib/premium-shared"
import { getPlan } from "@/lib/server/premium"
import { UID_RE } from "@/lib/server/route-utils"
import { ID_RE, transaction } from "@/lib/server/store"

export const dynamic = "force-dynamic"

// Appelée par onReadyForServerApproval : on valide le paiement côté serveur avant de l'approuver.
// Deux types de paiement : "donation" (don libre) et "subscription" (abonnement premium au prix fixé par le créateur).
export async function POST(request: Request) {
  try {
    const user = await verifyPiUser(request)
    const paymentId = await readStringField(request, "paymentId")

    const payment = await getPayment(paymentId)

    if (payment.user_uid !== user.uid) throw new PiServerError("Payment does not belong to this user", 403)
    if (payment.status.cancelled || payment.status.user_cancelled) throw new PiServerError("Payment was cancelled", 409)

    const type = payment.metadata?.type
    if (type === DONATION_PAYMENT_TYPE) {
      if (payment.amount < DONATION_LIMITS.MIN || payment.amount > DONATION_LIMITS.MAX) {
        throw new PiServerError("Amount out of allowed range", 400)
      }
      // Un don lié à une vidéo : la vidéo doit exister et accepter les dons.
      const videoId = payment.metadata?.videoId
      if (videoId !== undefined && videoId !== null) {
        if (typeof videoId !== "string" || !ID_RE.test(videoId)) throw new PiServerError("Invalid video", 400)
        const accepts = await transaction((db) => {
          const v = db.videos.find((x) => x.id === videoId && x.status === "ready")
          return Boolean(v && v.enableDonations)
        })
        if (!accepts) throw new PiServerError("This video does not accept donations", 400)
      }
    } else if (type === SUBSCRIPTION_PAYMENT_TYPE) {
      const creatorUid = payment.metadata?.creatorUid
      if (typeof creatorUid !== "string" || !UID_RE.test(creatorUid)) throw new PiServerError("Invalid creator", 400)
      if (creatorUid === user.uid) throw new PiServerError("You cannot subscribe to yourself", 400)
      // Le montant doit être EXACTEMENT le prix fixé par le créateur (jamais celui envoyé par le client).
      const price = await transaction((db) => {
        const plan = getPlan(db, creatorUid)
        return plan?.enabled ? plan.pricePi : null
      })
      if (price === null) throw new PiServerError("This creator has no premium subscription", 400)
      if (Math.abs(payment.amount - price) > 1e-7) throw new PiServerError("Amount does not match the subscription price", 400)
    } else {
      throw new PiServerError("Unsupported payment type", 400)
    }

    if (!payment.status.developer_approved) await approvePayment(paymentId)
    return NextResponse.json({ approved: true })
  } catch (error) {
    return errorResponse(error)
  }
}

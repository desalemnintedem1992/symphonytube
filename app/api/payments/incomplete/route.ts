import { NextResponse } from "next/server"
import { cancelPayment, completePayment, errorResponse, getPayment, readStringField } from "@/lib/pi-server"

export const dynamic = "force-dynamic"

// Appelée via onIncompletePaymentFound pendant Pi.authenticate (le jeton n'est pas encore disponible côté client).
// On ne fait confiance qu'à l'état du paiement renvoyé par Pi avec la clé serveur :
//  - paiement approuvé avec une transaction vérifiée  -> on le clôture
//  - paiement sans transaction                        -> on l'annule pour débloquer l'utilisateur
export async function POST(request: Request) {
  try {
    const paymentId = await readStringField(request, "paymentId")
    const payment = await getPayment(paymentId)

    if (payment.status.developer_completed || payment.status.cancelled || payment.status.user_cancelled) {
      return NextResponse.json({ handled: false, reason: "already_final" })
    }

    if (payment.transaction?.txid) {
      await completePayment(paymentId, payment.transaction.txid)
      return NextResponse.json({ handled: true, action: "completed" })
    }

    await cancelPayment(paymentId)
    return NextResponse.json({ handled: true, action: "cancelled" })
  } catch (error) {
    return errorResponse(error)
  }
}

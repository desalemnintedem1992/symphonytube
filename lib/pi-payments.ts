"use client"

import type { DonationMetadata } from "./pi-payments-shared"
import type { SubscriptionMetadata } from "./premium-shared"

export type PaymentMetadata = DonationMetadata | SubscriptionMetadata

export interface DonationRequest {
  amount: number
  memo: string
  metadata: PaymentMetadata
  accessToken: string
}

export interface DonationResult {
  paymentId: string
  txid: string
}

export class PaymentCancelledError extends Error {
  constructor() {
    super("Payment cancelled")
  }
}

async function postJson(url: string, accessToken: string, body: unknown) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${accessToken}` },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    throw new Error((data as { error?: string }).error ?? `Request failed (${res.status})`)
  }
  return res.json()
}

/**
 * Lance un vrai paiement Pi (utilisateur -> application) via le Pi SDK : dons et abonnements premium.
 * Se résout quand le paiement est terminé côté serveur, et se rejette si l'utilisateur
 * annule ou si une étape échoue.
 */
export function createPiPayment({ amount, memo, metadata, accessToken }: DonationRequest): Promise<DonationResult> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !window.Pi?.createPayment) {
      reject(new Error("Pi SDK indisponible. Ouvrez l'application dans Pi Browser."))
      return
    }

    window.Pi.createPayment(
      { amount, memo, metadata: { ...metadata } },
      {
        onReadyForServerApproval: (paymentId) => {
          postJson("/api/payments/approve", accessToken, { paymentId }).catch(reject)
        },
        onReadyForServerCompletion: (paymentId, txid) => {
          postJson("/api/payments/complete", accessToken, { paymentId, txid })
            .then(() => resolve({ paymentId, txid }))
            .catch(reject)
        },
        onCancel: () => reject(new PaymentCancelledError()),
        onError: (error) => reject(error),
      },
    )
  })
}

/** Alias conservé pour les dons. */
export const createDonation = createPiPayment

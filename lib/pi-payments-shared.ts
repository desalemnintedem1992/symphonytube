// Constantes et types partagés entre le client et le serveur pour les paiements Pi.
// (Pas de "use client" : ce fichier est importé aussi par les routes /api.)

export const DONATION_LIMITS = {
  MIN: 0.1, // π
  MAX: 100, // π
} as const

export const DONATION_PAYMENT_TYPE = "donation" as const

export interface DonationMetadata {
  type: typeof DONATION_PAYMENT_TYPE
  recipient: string
  videoId?: string
  message?: string
}

/** Sous-ensemble de l'objet PaymentDTO renvoyé par l'API Pi Platform. */
export interface PiPaymentDTO {
  identifier: string
  user_uid: string
  amount: number
  memo: string
  metadata: Record<string, unknown> | null
  status: {
    developer_approved: boolean
    transaction_verified: boolean
    developer_completed: boolean
    cancelled: boolean
    user_cancelled: boolean
  }
  transaction: { txid: string; verified: boolean; _link: string } | null
}

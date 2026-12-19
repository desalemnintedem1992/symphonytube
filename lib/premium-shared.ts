// Constantes et types partagés (client + serveur) pour l'abonnement premium et l'essai gratuit.

export const TRIAL_DAYS = 7
export const SUBSCRIPTION_DAYS = 30
export const PLAN_LIMITS = { MIN: 0.5, MAX: 100 } as const // π par période de 30 jours
export const SUBSCRIPTION_PAYMENT_TYPE = "subscription" as const

export interface SubscriptionMetadata {
  type: typeof SUBSCRIPTION_PAYMENT_TYPE
  recipient: string
  creatorUid: string
}

export interface PlanDTO {
  creatorUid: string
  creatorUsername: string
  enabled: boolean
  pricePi: number
  trialEnabled: boolean
  trialDays: number
  subscriptionDays: number
}

export type AccessReason = "free" | "owner" | "trial" | "paid" | "locked"

export interface AccessDTO {
  allowed: boolean
  reason: AccessReason
  /** Fin de l'essai ou de l'abonnement en cours (null si sans objet). */
  expiresAt: string | null
  /** URL de lecture (avec jeton signé pour les vidéos premium) ; null si l'accès est verrouillé. */
  streamUrl: string | null
  plan: PlanDTO | null
  /** Le spectateur peut démarrer l'essai gratuit (jamais utilisé avec ce créateur). */
  trialAvailable: boolean
}

export interface OwnPlanDTO extends PlanDTO {
  activeSubscribers: number
  activeTrials: number
}

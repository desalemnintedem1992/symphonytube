"use client"

import { useState } from "react"
import { Gift, Lock, Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"
import { usePiAuth } from "@/contexts/pi-auth-context"
import { useToast } from "@/hooks/use-toast"
import { apiFetch } from "@/lib/client-api"
import { createPiPayment, PaymentCancelledError } from "@/lib/pi-payments"
import { SUBSCRIPTION_PAYMENT_TYPE, type AccessDTO } from "@/lib/premium-shared"
import { PLACEHOLDER_THUMB, type VideoDTO } from "@/lib/video-types"

/** Affichée à la place du lecteur quand la vidéo est réservée aux abonnés premium du créateur. */
export function PremiumGate({ video, access, onUnlocked }: { video: VideoDTO; access: AccessDTO; onUnlocked: () => void }) {
  const { piAccessToken } = usePiAuth()
  const { toast } = useToast()
  const [busy, setBusy] = useState<"trial" | "pay" | null>(null)
  const plan = access.plan

  const startTrial = async () => {
    if (!piAccessToken) return
    setBusy("trial")
    try {
      await apiFetch(`/api/creators/${video.ownerUid}/trial`, { method: "POST", token: piAccessToken })
      toast({ title: "Essai gratuit activé", description: `Profitez de toutes les vidéos premium de ${video.ownerUsername} pendant ${plan?.trialDays ?? 7} jours.` })
      onUnlocked()
    } catch (error) {
      toast({ title: "Impossible de démarrer l'essai", description: error instanceof Error ? error.message : "Erreur", variant: "destructive" })
    } finally {
      setBusy(null)
    }
  }

  const subscribe = async () => {
    if (!piAccessToken || !plan) return
    setBusy("pay")
    try {
      await createPiPayment({
        amount: plan.pricePi,
        memo: `Premium ${video.ownerUsername}`.slice(0, 28),
        metadata: { type: SUBSCRIPTION_PAYMENT_TYPE, recipient: video.ownerUsername, creatorUid: video.ownerUid },
        accessToken: piAccessToken,
      })
      toast({ title: "Abonnement activé", description: `Accès premium pendant ${plan.subscriptionDays} jours. Merci !` })
      onUnlocked()
    } catch (error) {
      if (error instanceof PaymentCancelledError) {
        toast({ title: "Paiement annulé", description: "Aucun montant n'a été débité." })
      } else {
        toast({ title: "Échec du paiement", description: error instanceof Error ? error.message : "Erreur", variant: "destructive" })
      }
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="relative w-full aspect-video bg-black overflow-hidden">
      <img src={video.thumbnailUrl ?? PLACEHOLDER_THUMB} alt="" className="absolute inset-0 h-full w-full object-cover opacity-30 blur-sm" />
      <div className="relative z-10 flex h-full flex-col items-center justify-center gap-3 p-4 text-center text-white">
        <Lock className="h-8 w-8" />
        <p className="font-semibold text-balance">Vidéo réservée aux abonnés premium de {video.ownerUsername}</p>
        <div className="flex w-full max-w-xs flex-col gap-2">
          {access.trialAvailable && (
            <Button onClick={startTrial} disabled={busy !== null} variant="secondary">
              <Gift className="mr-2 h-4 w-4" />
              {busy === "trial" ? "Activation..." : `Essai gratuit ${plan?.trialDays ?? 7} jours`}
            </Button>
          )}
          {plan && plan.pricePi > 0 && (
            <Button onClick={subscribe} disabled={busy !== null}>
              <Sparkles className="mr-2 h-4 w-4" />
              {busy === "pay" ? "Paiement en cours..." : `S'abonner · ${plan.pricePi}π / ${plan.subscriptionDays} jours`}
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}

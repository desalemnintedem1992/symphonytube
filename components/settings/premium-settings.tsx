"use client"

import { useEffect, useState } from "react"
import { Coins, Gift, Users } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { usePiAuth } from "@/contexts/pi-auth-context"
import { useToast } from "@/hooks/use-toast"
import { apiFetch } from "@/lib/client-api"
import { PLAN_LIMITS, SUBSCRIPTION_DAYS, TRIAL_DAYS, type OwnPlanDTO } from "@/lib/premium-shared"

/** Le créateur règle son abonnement premium : activation, prix en π par 30 jours, essai gratuit de 7 jours. */
export function PremiumSettings() {
  const { piAccessToken } = usePiAuth()
  const { toast } = useToast()
  const [loaded, setLoaded] = useState(false)
  const [saving, setSaving] = useState(false)
  const [enabled, setEnabled] = useState(false)
  const [trialEnabled, setTrialEnabled] = useState(true)
  const [price, setPrice] = useState("")
  const [stats, setStats] = useState({ subscribers: 0, trials: 0 })

  useEffect(() => {
    if (!piAccessToken) return
    apiFetch<{ plan: OwnPlanDTO }>("/api/me/plan", { token: piAccessToken })
      .then(({ plan }) => {
        setEnabled(plan.enabled)
        setTrialEnabled(plan.enabled ? plan.trialEnabled : true)
        setPrice(plan.pricePi > 0 ? String(plan.pricePi) : "")
        setStats({ subscribers: plan.activeSubscribers, trials: plan.activeTrials })
        setLoaded(true)
      })
      .catch(() => setLoaded(true))
  }, [piAccessToken])

  const parsed = Number.parseFloat(price)
  const priceOk = Number.isFinite(parsed) && parsed >= PLAN_LIMITS.MIN && parsed <= PLAN_LIMITS.MAX
  const canSave = !saving && piAccessToken && (!enabled || priceOk)

  const save = async () => {
    if (!piAccessToken) return
    setSaving(true)
    try {
      const { plan } = await apiFetch<{ plan: OwnPlanDTO }>("/api/me/plan", {
        method: "PUT",
        token: piAccessToken,
        body: JSON.stringify({ enabled, trialEnabled, pricePi: priceOk ? parsed : 0 }),
      })
      setStats({ subscribers: plan.activeSubscribers, trials: plan.activeTrials })
      toast({ title: "Réglages enregistrés", description: plan.enabled ? "Votre abonnement premium est actif." : "Votre abonnement premium est désactivé." })
    } catch (error) {
      toast({ title: "Échec de l'enregistrement", description: error instanceof Error ? error.message : "Erreur", variant: "destructive" })
    } finally {
      setSaving(false)
    }
  }

  if (!loaded) return <p className="text-sm text-muted-foreground">Chargement...</p>

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between p-4 border rounded-xl bg-card">
        <div className="space-y-0.5 pr-3">
          <Label htmlFor="premium-enabled">Activer l'abonnement premium</Label>
          <p className="text-xs text-muted-foreground">
            Vos vidéos marquées « premium » ne sont lisibles que par vos abonnés (ou pendant leur essai gratuit).
          </p>
        </div>
        <Switch id="premium-enabled" checked={enabled} onCheckedChange={setEnabled} />
      </div>

      {enabled && (
        <>
          <div className="space-y-2 p-4 border rounded-xl bg-card">
            <Label htmlFor="premium-price">Prix pour {SUBSCRIPTION_DAYS} jours (π)</Label>
            <div className="relative">
              <Coins className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                id="premium-price"
                type="number"
                inputMode="decimal"
                step="0.01"
                min={PLAN_LIMITS.MIN}
                max={PLAN_LIMITS.MAX}
                placeholder="Ex : 2"
                className="pl-10"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Entre {PLAN_LIMITS.MIN}π et {PLAN_LIMITS.MAX}π. Le montant est vérifié côté serveur à chaque paiement.
            </p>
          </div>

          <div className="flex items-center justify-between p-4 border rounded-xl bg-card">
            <div className="space-y-0.5 pr-3">
              <Label htmlFor="premium-trial" className="flex items-center gap-2">
                <Gift className="w-4 h-4" /> Essai gratuit de {TRIAL_DAYS} jours
              </Label>
              <p className="text-xs text-muted-foreground">
                Chaque spectateur peut essayer gratuitement vos vidéos premium une seule fois.
              </p>
            </div>
            <Switch id="premium-trial" checked={trialEnabled} onCheckedChange={setTrialEnabled} />
          </div>
        </>
      )}

      <div className="flex items-center gap-3 p-4 border rounded-xl bg-muted/50 text-sm">
        <Users className="w-5 h-5 text-muted-foreground" />
        <span>
          {stats.subscribers} abonné{stats.subscribers > 1 ? "s" : ""} payant{stats.subscribers > 1 ? "s" : ""} · {stats.trials} en essai gratuit
        </span>
      </div>

      <Button className="w-full" size="lg" onClick={save} disabled={!canSave}>
        {saving ? "Enregistrement..." : "Enregistrer"}
      </Button>

      <p className="text-xs text-muted-foreground">
        Les paiements sont reçus par Symphonytube. Le reversement aux créateurs n'est pas automatique pour l'instant.
      </p>
    </div>
  )
}

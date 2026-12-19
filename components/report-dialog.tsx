"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { usePiAuth } from "@/contexts/pi-auth-context"
import { useToast } from "@/hooks/use-toast"
import { apiFetch } from "@/lib/client-api"
import { LIMITS_SOCIAL } from "@/lib/social-types"

interface ReportDialogProps {
  open: boolean
  onClose: () => void
  targetType: "video" | "post" | "comment" | "user"
  targetId: string
  label?: string
}

export function ReportDialog({ open, onClose, targetType, targetId, label }: ReportDialogProps) {
  const { piAccessToken } = usePiAuth()
  const { toast } = useToast()
  const [reason, setReason] = useState("")
  const [sending, setSending] = useState(false)

  const submit = async () => {
    if (!piAccessToken) return
    setSending(true)
    try {
      await apiFetch("/api/reports", { method: "POST", token: piAccessToken, body: JSON.stringify({ targetType, targetId, reason }) })
      toast({ title: "Signalement envoyé", description: "Merci : notre équipe va l'examiner." })
      setReason("")
      onClose()
    } catch (e) {
      toast({ title: "Envoi impossible", description: e instanceof Error ? e.message : "Erreur", variant: "destructive" })
    } finally {
      setSending(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && !sending && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Signaler {label ?? "ce contenu"}</DialogTitle>
          <DialogDescription>Dites-nous ce qui pose problème. Votre signalement est confidentiel.</DialogDescription>
        </DialogHeader>
        <Textarea
          rows={4}
          maxLength={LIMITS_SOCIAL.REPORT_REASON}
          placeholder="Ex : propos haineux, harcèlement, contenu inapproprié..."
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
        <div className="flex gap-2">
          <Button variant="outline" className="flex-1 bg-transparent" onClick={onClose} disabled={sending}>
            Annuler
          </Button>
          <Button className="flex-1" onClick={submit} disabled={sending || reason.trim().length < 3}>
            {sending ? "Envoi..." : "Envoyer"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

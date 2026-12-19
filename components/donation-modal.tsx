"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Coins, Heart } from "lucide-react"
import { usePiAuth } from "@/contexts/pi-auth-context"
import { useToast } from "@/hooks/use-toast"
import { createDonation, PaymentCancelledError } from "@/lib/pi-payments"
import { DONATION_LIMITS, DONATION_PAYMENT_TYPE } from "@/lib/pi-payments-shared"

interface DonationModalProps {
  isOpen: boolean
  onClose: () => void
  recipient: {
    name: string
    avatar: string
  }
  videoTitle?: string
  videoId?: string
}

export function DonationModal({ isOpen, onClose, recipient, videoTitle, videoId }: DonationModalProps) {
  const [amount, setAmount] = useState("")
  const [message, setMessage] = useState("")
  const [isSending, setIsSending] = useState(false)
  const { piAccessToken } = usePiAuth()
  const { toast } = useToast()

  const parsedAmount = Number.parseFloat(amount)
  const isValidAmount =
    Number.isFinite(parsedAmount) && parsedAmount >= DONATION_LIMITS.MIN && parsedAmount <= DONATION_LIMITS.MAX

  const handleDonate = async () => {
    if (!isValidAmount) {
      toast({
        title: "Montant invalide",
        description: `Entrez un montant entre ${DONATION_LIMITS.MIN}π et ${DONATION_LIMITS.MAX}π.`,
        variant: "destructive",
      })
      return
    }
    if (!piAccessToken) {
      toast({ title: "Non connecté", description: "Reconnectez-vous avec Pi Network.", variant: "destructive" })
      return
    }

    setIsSending(true)
    try {
      await createDonation({
        amount: parsedAmount,
        memo: `Don - ${recipient.name}`.slice(0, 28),
        metadata: {
          type: DONATION_PAYMENT_TYPE,
          recipient: recipient.name,
          videoId,
          message: message.trim().slice(0, 200) || undefined,
        },
        accessToken: piAccessToken,
      })
      toast({ title: "Merci pour votre soutien !", description: `Don de ${parsedAmount}π effectué avec succès.` })
      setAmount("")
      setMessage("")
      onClose()
    } catch (error) {
      if (error instanceof PaymentCancelledError) {
        toast({ title: "Paiement annulé", description: "Aucun montant n'a été débité." })
      } else {
        toast({
          title: "Échec du paiement",
          description: error instanceof Error ? error.message : "Une erreur est survenue.",
          variant: "destructive",
        })
      }
    } finally {
      setIsSending(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && !isSending && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Heart className="w-5 h-5 text-destructive" fill="currentColor" />
            Soutenir {recipient.name}
          </DialogTitle>
          {videoTitle && <DialogDescription>{videoTitle}</DialogDescription>}
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="donation-amount">Montant (π)</Label>
            <div className="relative">
              <Coins className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                id="donation-amount"
                type="number"
                step="0.01"
                min={DONATION_LIMITS.MIN}
                max={DONATION_LIMITS.MAX}
                placeholder="0.00"
                className="pl-10"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                disabled={isSending}
              />
            </div>
            <div className="flex gap-2">
              {[1, 5, 10, 25].map((value) => (
                <Button
                  key={value}
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setAmount(value.toString())}
                  disabled={isSending}
                >
                  {value}π
                </Button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="donation-message">Message (optionnel)</Label>
            <Textarea
              id="donation-message"
              placeholder="Laissez un message d'encouragement..."
              rows={3}
              maxLength={200}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              disabled={isSending}
            />
          </div>

          <div className="p-4 rounded-xl bg-primary/10 border border-primary/20">
            <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
              <Heart className="w-4 h-4" />
              <span>
                Le paiement est effectué avec Pi Network et confirmé dans votre portefeuille Pi. Le don est reçu par
                Symphonytube pour soutenir {recipient.name}.
              </span>
            </div>
            <div className="flex justify-between font-semibold mt-3">
              <span>Total</span>
              <span className="text-primary text-lg">{amount || "0.00"}π</span>
            </div>
          </div>
        </div>

        <div className="flex gap-3">
          <Button variant="outline" onClick={onClose} disabled={isSending} className="flex-1 bg-transparent">
            Annuler
          </Button>
          <Button onClick={handleDonate} disabled={isSending || !isValidAmount} className="flex-1">
            {isSending ? "Paiement en cours..." : "Envoyer le don"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

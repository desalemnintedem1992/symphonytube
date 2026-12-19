"use client"

import { useState } from "react"
import { KeyRound, ShieldAlert } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { useSocial } from "@/contexts/social-context"
import { useToast } from "@/hooks/use-toast"

/** Affiché quand le compte a déjà une clé de messagerie mais que cet appareil ne l'a pas. */
export function KeyRestoreCard() {
  const { restoreKey, resetKey } = useSocial()
  const { toast } = useToast()
  const [backup, setBackup] = useState("")
  const [pass, setPass] = useState("")
  const [busy, setBusy] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)

  const restore = async () => {
    setBusy(true)
    try {
      const ok = await restoreKey(backup, pass)
      if (!ok) toast({ title: "Restauration impossible", description: "Phrase secrète incorrecte, ou sauvegarde d'une ancienne clé.", variant: "destructive" })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="rounded-xl border bg-card p-4 space-y-4">
      <div className="flex gap-3">
        <KeyRound className="w-6 h-6 text-primary flex-shrink-0" />
        <div className="space-y-1">
          <h2 className="font-semibold">Nouvel appareil détecté</h2>
          <p className="text-sm text-muted-foreground">
            Vos messages sont chiffrés avec une clé qui reste sur votre appareil d'origine. Collez ici votre sauvegarde de clé pour retrouver votre historique.
          </p>
        </div>
      </div>
      <Textarea rows={3} placeholder="symphokey1...." value={backup} onChange={(e) => setBackup(e.target.value)} />
      <Input type="password" placeholder="Phrase secrète de la sauvegarde" value={pass} onChange={(e) => setPass(e.target.value)} />
      <Button className="w-full" disabled={busy || !backup.trim() || !pass} onClick={restore}>
        {busy ? "Restauration..." : "Restaurer ma clé"}
      </Button>

      <div className="border-t pt-4 space-y-2">
        <p className="text-sm text-muted-foreground flex gap-2">
          <ShieldAlert className="w-4 h-4 flex-shrink-0 mt-0.5" />
          Pas de sauvegarde ? Vous pouvez repartir de zéro, mais l'ancien historique de messages restera illisible.
        </p>
        <Button variant="outline" className="w-full bg-transparent text-destructive" onClick={() => setConfirmReset(true)}>
          Créer une nouvelle clé
        </Button>
      </div>

      <AlertDialog open={confirmReset} onOpenChange={setConfirmReset}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Perdre l'ancien historique ?</AlertDialogTitle>
            <AlertDialogDescription>
              Vos anciens messages ne pourront plus jamais être déchiffrés. Vos contacts verront que votre code de sécurité a changé.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={() => resetKey()}>Créer une nouvelle clé</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

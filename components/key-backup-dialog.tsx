"use client"

import { useState } from "react"
import { Copy, Download } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { useSocial } from "@/contexts/social-context"
import { useToast } from "@/hooks/use-toast"

export function KeyBackupDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { backupKey } = useSocial()
  const { toast } = useToast()
  const [pass, setPass] = useState("")
  const [backup, setBackup] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const generate = async () => {
    setBusy(true)
    try {
      setBackup(await backupKey(pass))
    } finally {
      setBusy(false)
    }
  }

  const close = () => {
    setPass("")
    setBackup(null)
    onClose()
  }

  const download = () => {
    if (!backup) return
    const url = URL.createObjectURL(new Blob([backup], { type: "text/plain" }))
    const a = document.createElement("a")
    a.href = url
    a.download = "symphonytube-sauvegarde-cle.txt"
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && close()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Sauvegarder ma clé de messagerie</DialogTitle>
          <DialogDescription>
            Cette sauvegarde, protégée par une phrase secrète, permet de retrouver vos messages sur un autre téléphone. Ni Symphonytube ni Pi ne peuvent la récupérer : conservez-la précieusement.
          </DialogDescription>
        </DialogHeader>

        {!backup ? (
          <div className="space-y-3">
            <Input type="password" placeholder="Choisissez une phrase secrète (8 caractères min.)" value={pass} onChange={(e) => setPass(e.target.value)} />
            <Button className="w-full" disabled={busy || pass.length < 8} onClick={generate}>
              {busy ? "Chiffrement..." : "Créer la sauvegarde"}
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            <Textarea readOnly rows={4} value={backup} onFocus={(e) => e.currentTarget.select()} />
            <div className="flex gap-2">
              <Button
                variant="outline"
                className="flex-1 bg-transparent"
                onClick={() => navigator.clipboard.writeText(backup).then(() => toast({ title: "Sauvegarde copiée" }))}
              >
                <Copy className="w-4 h-4 mr-2" />
                Copier
              </Button>
              <Button variant="outline" className="flex-1 bg-transparent" onClick={download}>
                <Download className="w-4 h-4 mr-2" />
                Télécharger
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">Sans la phrase secrète, cette sauvegarde est inutilisable. Ne la partagez avec personne.</p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

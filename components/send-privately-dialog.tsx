"use client"

import { useEffect, useState } from "react"
import { Send } from "lucide-react"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { useSocial } from "@/contexts/social-context"
import { usePiAuth } from "@/contexts/pi-auth-context"
import { useToast } from "@/hooks/use-toast"
import { apiFetch } from "@/lib/client-api"
import { sendEncrypted } from "@/lib/messaging-client"
import type { UserDTO } from "@/lib/social-types"

/** Envoie une vidéo à quelqu'un en message privé chiffré. */
export function SendPrivatelyDialog({ open, onClose, videoId, title }: { open: boolean; onClose: () => void; videoId: string; title: string }) {
  const { piAccessToken, piUid } = usePiAuth()
  const { keys } = useSocial()
  const { toast } = useToast()
  const [query, setQuery] = useState("")
  const [users, setUsers] = useState<UserDTO[]>([])
  const [sentTo, setSentTo] = useState<Set<string>>(new Set())
  const [busy, setBusy] = useState<string | null>(null)

  useEffect(() => {
    if (!open || !piAccessToken) return
    const t = setTimeout(() => {
      apiFetch<{ users: UserDTO[] }>(`/api/users?q=${encodeURIComponent(query.trim())}&limit=15`, { token: piAccessToken })
        .then((d) => setUsers(d.users))
        .catch(() => setUsers([]))
    }, 250)
    return () => clearTimeout(t)
  }, [open, query, piAccessToken])

  const send = async (user: UserDTO) => {
    if (keys.status !== "ready" || !piAccessToken || !piUid) {
      toast({ title: "Messagerie non prête", description: "Ouvrez d'abord l'onglet Messages pour l'activer.", variant: "destructive" })
      return
    }
    setBusy(user.uid)
    try {
      await sendEncrypted({ token: piAccessToken, myUid: piUid, peerUid: user.uid, myPrivate: keys.pair.privateKey, payload: { t: "video", videoId, title: title.slice(0, 120) } })
      setSentTo((prev) => new Set(prev).add(user.uid))
    } catch (e) {
      toast({ title: "Envoi impossible", description: e instanceof Error ? e.message : "Erreur", variant: "destructive" })
    } finally {
      setBusy(null)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Envoyer en privé</DialogTitle>
          <DialogDescription>Le message est chiffré de bout en bout.</DialogDescription>
        </DialogHeader>
        <Input placeholder="Rechercher une personne..." value={query} onChange={(e) => setQuery(e.target.value)} />
        <div className="max-h-72 overflow-y-auto space-y-2">
          {users.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">Aucune personne trouvée.</p>}
          {users.map((u) => (
            <div key={u.uid} className="flex items-center gap-3 p-2 rounded-lg border">
              <Avatar className="w-9 h-9">
                <AvatarFallback>{u.username[0]?.toUpperCase()}</AvatarFallback>
              </Avatar>
              <span className="flex-1 text-sm font-medium truncate">{u.username}</span>
              <Button size="sm" variant={sentTo.has(u.uid) ? "outline" : "default"} disabled={busy === u.uid || sentTo.has(u.uid)} onClick={() => send(u)}>
                <Send className="w-3.5 h-3.5 mr-1" />
                {sentTo.has(u.uid) ? "Envoyé" : "Envoyer"}
              </Button>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  )
}

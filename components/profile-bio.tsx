"use client"

import { useEffect, useState } from "react"
import { Pencil } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { useSocial } from "@/contexts/social-context"
import { usePiAuth } from "@/contexts/pi-auth-context"
import { useToast } from "@/hooks/use-toast"
import { apiFetch } from "@/lib/client-api"
import { LIMITS_SOCIAL, type UserDTO } from "@/lib/social-types"

export function ProfileBio() {
  const { me } = useSocial()
  const { piAccessToken } = usePiAuth()
  const { toast } = useToast()
  const [editing, setEditing] = useState(false)
  const [bio, setBio] = useState("")
  const [saved, setSaved] = useState<string | null>(null)

  useEffect(() => {
    if (me) setBio(me.bio)
  }, [me])

  const save = async () => {
    if (!piAccessToken) return
    try {
      const res = await apiFetch<{ user: UserDTO }>("/api/me", { method: "PATCH", token: piAccessToken, body: JSON.stringify({ bio }) })
      setSaved(res.user.bio)
      setEditing(false)
      toast({ title: "Bio enregistrée" })
    } catch (e) {
      toast({ title: "Enregistrement impossible", description: e instanceof Error ? e.message : "Erreur", variant: "destructive" })
    }
  }

  const shown = saved ?? me?.bio ?? ""

  return (
    <div className="px-4 space-y-2">
      {editing ? (
        <>
          <Textarea rows={3} maxLength={LIMITS_SOCIAL.BIO} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Présentez-vous en quelques mots..." />
          <div className="flex gap-2">
            <Button size="sm" onClick={save}>
              Enregistrer
            </Button>
            <Button size="sm" variant="outline" className="bg-transparent" onClick={() => setEditing(false)}>
              Annuler
            </Button>
          </div>
        </>
      ) : (
        <div className="flex items-start gap-2">
          <p className={`flex-1 text-sm whitespace-pre-line ${shown ? "" : "text-muted-foreground"}`}>{shown || "Ajoutez une bio pour vous présenter à la communauté."}</p>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setEditing(true)} aria-label="Modifier la bio">
            <Pencil className="w-4 h-4" />
          </Button>
        </div>
      )}
    </div>
  )
}

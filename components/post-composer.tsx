"use client"

import { useState } from "react"
import { HandHeart, PenLine } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { usePiAuth } from "@/contexts/pi-auth-context"
import { useToast } from "@/hooks/use-toast"
import { apiFetch } from "@/lib/client-api"
import { LIMITS_SOCIAL, type PostDTO, type PostKind } from "@/lib/social-types"

export function PostComposer({ kind, onCreated }: { kind: PostKind; onCreated: (post: PostDTO) => void }) {
  const { piAccessToken } = usePiAuth()
  const { toast } = useToast()
  const [content, setContent] = useState("")
  const [anonymous, setAnonymous] = useState(false)
  const [sending, setSending] = useState(false)
  const isPrayer = kind === "prayer"
  const max = isPrayer ? LIMITS_SOCIAL.PRAYER : LIMITS_SOCIAL.POST

  const submit = async () => {
    if (!piAccessToken || !content.trim()) return
    setSending(true)
    try {
      const res = await apiFetch<{ post: PostDTO }>("/api/posts", {
        method: "POST",
        token: piAccessToken,
        body: JSON.stringify({ kind, content, anonymous: isPrayer && anonymous }),
      })
      onCreated(res.post)
      setContent("")
      setAnonymous(false)
    } catch (e) {
      toast({ title: "Publication impossible", description: e instanceof Error ? e.message : "Erreur", variant: "destructive" })
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="rounded-xl border bg-card p-4 space-y-3">
      <Textarea
        rows={3}
        maxLength={max}
        placeholder={isPrayer ? "Partagez un sujet de prière. La communauté priera pour vous 🙏" : "Partagez une pensée, un verset, un encouragement..."}
        value={content}
        onChange={(e) => setContent(e.target.value)}
      />
      <div className="flex items-center justify-between gap-3 flex-wrap">
        {isPrayer ? (
          <div className="flex items-center gap-2">
            <Switch id="anon" checked={anonymous} onCheckedChange={setAnonymous} />
            <Label htmlFor="anon" className="text-sm">
              Rester anonyme
            </Label>
          </div>
        ) : (
          <span className="text-xs text-muted-foreground">
            {content.length}/{max}
          </span>
        )}
        <Button onClick={submit} disabled={sending || !content.trim()}>
          {isPrayer ? <HandHeart className="w-4 h-4 mr-2" /> : <PenLine className="w-4 h-4 mr-2" />}
          {sending ? "Publication..." : isPrayer ? "Demander la prière" : "Publier"}
        </Button>
      </div>
      {isPrayer && anonymous && (
        <p className="text-xs text-muted-foreground">Votre pseudo ne sera pas affiché. Les administrateurs de la plateforme peuvent toutefois voir l'auteur en cas d'abus.</p>
      )}
    </div>
  )
}

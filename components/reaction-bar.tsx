"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { usePiAuth } from "@/contexts/pi-auth-context"
import { useToast } from "@/hooks/use-toast"
import { apiFetch } from "@/lib/client-api"
import { PRAY_REACTION, REACTIONS, type ReactionSummary } from "@/lib/social-types"

interface ReactionBarProps {
  targetType: "video" | "post"
  targetId: string
  /** "prayer" : un seul bouton « Je prie ». Sinon les 4 réactions (🙏 Amen, ❤️, 😊, 🙌). */
  kind?: "video" | "post" | "prayer"
  initial?: ReactionSummary
}

export function ReactionBar({ targetType, targetId, kind = targetType, initial }: ReactionBarProps) {
  const { piAccessToken } = usePiAuth()
  const { toast } = useToast()
  const [summary, setSummary] = useState<ReactionSummary>(initial ?? { counts: {}, mine: null })

  useEffect(() => {
    if (initial) return
    apiFetch<{ reactions: ReactionSummary }>(`/api/reactions?targetType=${targetType}&targetId=${targetId}`, { token: piAccessToken })
      .then((d) => setSummary(d.reactions))
      .catch(() => undefined)
  }, [targetType, targetId, initial, piAccessToken])

  const react = async (type: string) => {
    if (!piAccessToken) return
    const before = summary
    // Mise à jour immédiate (optimiste), annulée en cas d'erreur.
    const counts = { ...summary.counts }
    if (summary.mine) counts[summary.mine] = Math.max(0, (counts[summary.mine] ?? 1) - 1)
    const mine = summary.mine === type ? null : type
    if (mine) counts[mine] = (counts[mine] ?? 0) + 1
    setSummary({ counts, mine })
    try {
      const res = await apiFetch<{ reactions: ReactionSummary }>("/api/reactions", {
        method: "POST",
        token: piAccessToken,
        body: JSON.stringify({ targetType, targetId, type }),
      })
      setSummary(res.reactions)
    } catch (e) {
      setSummary(before)
      toast({ title: "Réaction impossible", description: e instanceof Error ? e.message : "Erreur", variant: "destructive" })
    }
  }

  const options = kind === "prayer" ? [PRAY_REACTION] : REACTIONS

  return (
    <div className="flex flex-wrap gap-2">
      {options.map((r) => {
        const active = summary.mine === r.id
        const count = summary.counts[r.id] ?? 0
        return (
          <Button
            key={r.id}
            type="button"
            size="sm"
            variant={active ? "default" : "outline"}
            className={`h-8 rounded-full px-3 ${active ? "" : "bg-transparent"}`}
            onClick={() => react(r.id)}
            aria-pressed={active}
            aria-label={r.label}
          >
            <span className="mr-1">{r.emoji}</span>
            {kind === "prayer" ? (active ? "Je prie" : "Prier") : null}
            {count > 0 && <span className={kind === "prayer" ? "ml-1" : ""}>{count}</span>}
          </Button>
        )
      })}
    </div>
  )
}

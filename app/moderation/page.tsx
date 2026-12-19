"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { AppHeader } from "@/components/app-header"
import { MobileNav } from "@/components/mobile-nav"
import { Button } from "@/components/ui/button"
import { useSocial } from "@/contexts/social-context"
import { usePiAuth } from "@/contexts/pi-auth-context"
import { useToast } from "@/hooks/use-toast"
import { apiFetch } from "@/lib/client-api"
import { timeAgo } from "@/lib/video-types"

interface AdminReport {
  id: string
  targetType: "video" | "post" | "comment" | "user"
  targetId: string
  reason: string
  createdAt: string
  reporter: string
  excerpt: string
}

const LABEL = { video: "Vidéo", post: "Publication", comment: "Commentaire", user: "Utilisateur" } as const

export default function ModerationPage() {
  const { isAdmin } = useSocial()
  const { piAccessToken } = usePiAuth()
  const { toast } = useToast()
  const [reports, setReports] = useState<AdminReport[] | null>(null)

  const load = useCallback(() => {
    if (!piAccessToken || !isAdmin) return
    apiFetch<{ reports: AdminReport[] }>("/api/admin/reports", { token: piAccessToken })
      .then((d) => setReports(d.reports))
      .catch(() => setReports([]))
  }, [piAccessToken, isAdmin])

  useEffect(load, [load])

  const act = async (reportId: string, action: "dismiss" | "takedown") => {
    if (!piAccessToken) return
    try {
      await apiFetch("/api/admin/reports", { method: "POST", token: piAccessToken, body: JSON.stringify({ reportId, action }) })
      setReports((prev) => prev?.filter((r) => r.id !== reportId) ?? prev)
    } catch (e) {
      toast({ title: "Action impossible", description: e instanceof Error ? e.message : "Erreur", variant: "destructive" })
    }
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen pb-20">
        <AppHeader />
        <main className="px-4 py-12 text-center text-muted-foreground">Cette page est réservée à l'équipe de modération.</main>
        <MobileNav />
      </div>
    )
  }

  return (
    <div className="min-h-screen pb-20">
      <AppHeader />
      <main className="px-4 py-6 space-y-4">
        <h1 className="text-2xl font-bold">Modération</h1>
        {reports === null ? (
          <p className="text-sm text-muted-foreground">Chargement...</p>
        ) : reports.length === 0 ? (
          <p className="text-sm text-muted-foreground">Aucun signalement en attente. 🎉</p>
        ) : (
          reports.map((r) => (
            <div key={r.id} className="rounded-xl border bg-card p-4 space-y-2">
              <p className="text-xs text-muted-foreground">
                {LABEL[r.targetType]} • signalé par {r.reporter} • {timeAgo(r.createdAt)}
              </p>
              <p className="text-sm font-medium break-words">{r.excerpt}</p>
              <p className="text-sm text-muted-foreground break-words">« {r.reason} »</p>
              <div className="flex gap-2 flex-wrap">
                {r.targetType === "video" && (
                  <Link href={`/watch/${r.targetId}`}>
                    <Button variant="outline" size="sm" className="bg-transparent">
                      Voir
                    </Button>
                  </Link>
                )}
                {r.targetType === "user" && (
                  <Link href={`/channel/${r.targetId}`}>
                    <Button variant="outline" size="sm" className="bg-transparent">
                      Voir le profil
                    </Button>
                  </Link>
                )}
                <Button variant="outline" size="sm" className="bg-transparent" onClick={() => act(r.id, "dismiss")}>
                  Rejeter
                </Button>
                {r.targetType !== "user" && (
                  <Button variant="destructive" size="sm" onClick={() => act(r.id, "takedown")}>
                    Supprimer le contenu
                  </Button>
                )}
              </div>
            </div>
          ))
        )}
      </main>
      <MobileNav />
    </div>
  )
}

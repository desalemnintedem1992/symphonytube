"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { Lock, Search, ShieldCheck } from "lucide-react"
import { AppHeader } from "@/components/app-header"
import { MobileNav } from "@/components/mobile-nav"
import { KeyBackupDialog } from "@/components/key-backup-dialog"
import { KeyRestoreCard } from "@/components/key-restore-card"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { useSocial } from "@/contexts/social-context"
import { usePiAuth } from "@/contexts/pi-auth-context"
import { apiFetch } from "@/lib/client-api"
import { decryptFor, getPeerKey, previewOf } from "@/lib/messaging-client"
import type { ConversationDTO } from "@/lib/social-types"
import { timeAgo } from "@/lib/video-types"

interface Row extends ConversationDTO {
  preview: string
}

export default function MessagesPage() {
  const { piAccessToken, piUid } = usePiAuth()
  const { keys } = useSocial()
  const [rows, setRows] = useState<Row[] | null>(null)
  const [backupOpen, setBackupOpen] = useState(false)

  const load = useCallback(async () => {
    if (!piAccessToken || !piUid || keys.status !== "ready") return
    try {
      const res = await apiFetch<{ conversations: ConversationDTO[] }>("/api/messages", { token: piAccessToken })
      const withPreview = await Promise.all(
        res.conversations.map(async (c) => {
          const peerKey = await getPeerKey(piAccessToken, c.peer.uid).catch(() => null)
          const payload = await decryptFor(c.last, keys.pair.privateKey, piUid, peerKey)
          const mine = c.last.fromUid === piUid
          return { ...c, preview: (mine ? "Vous : " : "") + previewOf(payload) }
        }),
      )
      setRows(withPreview)
    } catch {
      setRows((prev) => prev ?? [])
    }
  }, [piAccessToken, piUid, keys])

  useEffect(() => {
    load()
    const t = setInterval(() => document.visibilityState === "visible" && load(), 8000)
    return () => clearInterval(t)
  }, [load])

  return (
    <div className="min-h-screen pb-20">
      <AppHeader />

      <main className="px-4 py-6 space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Messages</h1>
          <div className="flex gap-2">
            {keys.status === "ready" && (
              <Button variant="outline" size="icon" className="bg-transparent" onClick={() => setBackupOpen(true)} aria-label="Sauvegarder ma clé">
                <ShieldCheck className="w-4 h-4" />
              </Button>
            )}
            <Link href="/people">
              <Button size="sm">
                <Search className="w-4 h-4 mr-1" />
                Nouveau
              </Button>
            </Link>
          </div>
        </div>

        <p className="text-xs text-muted-foreground flex items-center gap-1.5">
          <Lock className="w-3.5 h-3.5" />
          Chiffrés de bout en bout : seuls vous et votre correspondant pouvez les lire.
        </p>

        {keys.status === "loading" && <p className="text-sm text-muted-foreground text-center py-8">Activation de la messagerie sécurisée...</p>}
        {keys.status === "error" && <p className="text-sm text-destructive text-center py-8">{keys.message}</p>}
        {keys.status === "needs-restore" && <KeyRestoreCard />}

        {keys.status === "ready" &&
          (rows === null ? (
            <p className="text-sm text-muted-foreground text-center py-8">Chargement...</p>
          ) : rows.length === 0 ? (
            <div className="text-center py-12 space-y-4 text-muted-foreground">
              <p>Aucune conversation pour le moment.</p>
              <Link href="/people">
                <Button>Trouver quelqu'un à qui écrire</Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-2">
              {rows.map((c) => (
                <Link key={c.peer.uid} href={`/messages/${c.peer.uid}`} className={`flex items-center gap-3 p-3 rounded-xl border ${c.unread > 0 ? "bg-primary/10 border-primary/30" : "bg-card"}`}>
                  <Avatar className="w-12 h-12">
                    <AvatarFallback>{c.peer.username[0]?.toUpperCase()}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className={`text-sm truncate ${c.unread > 0 ? "font-bold" : "font-semibold"}`}>{c.peer.username}</p>
                      <span className="text-xs text-muted-foreground flex-shrink-0">{timeAgo(c.last.createdAt)}</span>
                    </div>
                    <p className={`text-sm truncate ${c.unread > 0 ? "text-foreground" : "text-muted-foreground"}`}>{c.preview}</p>
                  </div>
                  {c.unread > 0 && <span className="min-w-5 h-5 px-1.5 rounded-full bg-primary text-primary-foreground text-xs flex items-center justify-center">{c.unread}</span>}
                </Link>
              ))}
            </div>
          ))}
      </main>

      <KeyBackupDialog open={backupOpen} onClose={() => setBackupOpen(false)} />
      <MobileNav />
    </div>
  )
}

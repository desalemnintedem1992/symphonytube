"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Bell, CheckCheck } from "lucide-react"
import { AppHeader } from "@/components/app-header"
import { MobileNav } from "@/components/mobile-nav"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { useSocial } from "@/contexts/social-context"
import { usePiAuth } from "@/contexts/pi-auth-context"
import { apiFetch } from "@/lib/client-api"
import type { NotificationDTO } from "@/lib/social-types"
import { timeAgo } from "@/lib/video-types"

function hrefFor(n: NotificationDTO): string {
  if (n.targetType === "video" && n.targetId) return `/watch/${n.targetId}`
  if (n.targetType === "user" && n.targetId) return `/channel/${n.targetId}`
  return "/community"
}

export default function NotificationsPage() {
  const { piAccessToken } = usePiAuth()
  const { refreshBadges } = useSocial()
  const [items, setItems] = useState<NotificationDTO[] | null>(null)

  useEffect(() => {
    if (!piAccessToken) return
    apiFetch<{ notifications: NotificationDTO[] }>("/api/notifications", { token: piAccessToken })
      .then((d) => setItems(d.notifications))
      .catch(() => setItems([]))
  }, [piAccessToken])

  const markAllRead = async () => {
    if (!piAccessToken) return
    await apiFetch("/api/notifications", { method: "POST", token: piAccessToken }).catch(() => undefined)
    setItems((prev) => prev?.map((n) => ({ ...n, read: true })) ?? prev)
    refreshBadges()
  }

  const unread = items?.filter((n) => !n.read).length ?? 0

  return (
    <div className="min-h-screen pb-20">
      <AppHeader />

      <main className="px-4 py-6 space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Notifications</h1>
          {unread > 0 && (
            <Button variant="outline" size="sm" className="bg-transparent" onClick={markAllRead}>
              <CheckCheck className="w-4 h-4 mr-1" />
              Tout marquer comme lu
            </Button>
          )}
        </div>

        {items === null ? (
          <p className="text-sm text-muted-foreground text-center py-8">Chargement...</p>
        ) : items.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground space-y-2">
            <Bell className="w-10 h-10 mx-auto opacity-40" />
            <p>Rien pour le moment.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {items.map((n) => (
              <Link key={n.id} href={hrefFor(n)} onClick={markAllRead} className={`flex items-start gap-3 p-3 rounded-xl border ${n.read ? "bg-card" : "bg-primary/10 border-primary/30"}`}>
                <Avatar className="w-10 h-10">
                  <AvatarFallback>{n.actorUsername[0]?.toUpperCase()}</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="text-sm">
                    <span className="font-semibold">{n.actorUsername}</span> {n.text}
                  </p>
                  <p className="text-xs text-muted-foreground">{timeAgo(n.createdAt)}</p>
                </div>
                {!n.read && <span className="w-2 h-2 rounded-full bg-primary mt-2" />}
              </Link>
            ))}
          </div>
        )}
      </main>

      <MobileNav />
    </div>
  )
}

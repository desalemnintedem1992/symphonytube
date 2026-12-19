"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Settings, Upload, ExternalLink, Video, Heart, ShieldAlert } from "lucide-react"
import { AppHeader } from "@/components/app-header"
import { MobileNav } from "@/components/mobile-nav"
import { VideoList } from "@/components/video-list"
import { ProfileBio } from "@/components/profile-bio"
import { PostFeed } from "@/components/post-feed"
import { useSocial } from "@/contexts/social-context"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { usePiAuth } from "@/contexts/pi-auth-context"
import { apiFetch } from "@/lib/client-api"
import { formatViews, type MyStatsDTO } from "@/lib/video-types"

export default function ProfilePage() {
  const { userData, piUsername, piUid, piAccessToken } = usePiAuth()
  const { me, isAdmin } = useSocial()
  const displayName = piUsername ?? userData?.username ?? "Pioneer"
  const [stats, setStats] = useState<MyStatsDTO | null>(null)

  useEffect(() => {
    if (!piAccessToken) return
    apiFetch<{ stats: MyStatsDTO }>("/api/me/stats", { token: piAccessToken })
      .then((d) => setStats(d.stats))
      .catch(() => setStats(null))
  }, [piAccessToken])

  return (
    <div className="min-h-screen pb-20">
      <AppHeader />

      <main className="space-y-6">
        <div className="relative">
          <div className="h-32 bg-gradient-to-r from-primary to-accent" />
          <div className="px-4 -mt-12">
            <div className="flex items-end gap-4">
              <Avatar className="w-24 h-24 border-4 border-background">
                <AvatarFallback className="text-3xl">{displayName[0]?.toUpperCase()}</AvatarFallback>
              </Avatar>
              <div className="flex-1 pb-2 min-w-0">
                <h1 className="text-xl font-bold truncate">{displayName}</h1>
                <p className="text-sm text-muted-foreground">
                  {me?.followers ?? 0} abonné{(me?.followers ?? 0) > 1 ? "s" : ""} • {me?.following ?? 0} abonnement{(me?.following ?? 0) > 1 ? "s" : ""}
                </p>
              </div>
            </div>
          </div>
        </div>

        <ProfileBio />

        <div className="px-4 grid grid-cols-3 gap-3">
          <div className="text-center p-3 rounded-lg bg-card border">
            <div className="text-xl font-bold text-primary">{stats?.videos ?? 0}</div>
            <div className="text-xs text-muted-foreground">Vidéos</div>
          </div>
          <div className="text-center p-3 rounded-lg bg-card border">
            <div className="text-xl font-bold text-primary">{formatViews(stats?.views ?? 0)}</div>
            <div className="text-xs text-muted-foreground">Vues</div>
          </div>
          <div className="text-center p-3 rounded-lg bg-card border">
            <div className="text-xl font-bold text-primary">{stats?.donationsPi ?? 0}π</div>
            <div className="text-xs text-muted-foreground">Dons reçus</div>
          </div>
        </div>

        <div className="px-4 space-y-2">
          <Link href="/upload">
            <Button className="w-full" size="lg">
              <Upload className="w-4 h-4 mr-2" />
              Téléverser une vidéo
            </Button>
          </Link>
          <Link href="/my-videos">
            <Button variant="outline" className="w-full bg-transparent" size="lg">
              <Video className="w-4 h-4 mr-2" />
              Mes vidéos
            </Button>
          </Link>
          {piUid && (
            <Link href={`/channel/${piUid}`}>
              <Button variant="outline" className="w-full bg-transparent" size="lg">
                <ExternalLink className="w-4 h-4 mr-2" />
                Voir ma chaîne
              </Button>
            </Link>
          )}
          <Link href="/settings">
            <Button variant="outline" className="w-full bg-transparent" size="lg">
              <Settings className="w-4 h-4 mr-2" />
              Réglages
            </Button>
          </Link>
          {isAdmin && (
            <Link href="/moderation">
              <Button variant="outline" className="w-full bg-transparent" size="lg">
                <ShieldAlert className="w-4 h-4 mr-2" />
                Modération
              </Button>
            </Link>
          )}
        </div>

        {(stats?.donationsCount ?? 0) > 0 && (
          <p className="px-4 text-xs text-muted-foreground flex items-start gap-2">
            <Heart className="w-4 h-4 flex-shrink-0 mt-0.5" />
            {stats?.donationsCount} don(s) attribué(s) à vos vidéos. Ils sont reçus par Symphonytube ; le reversement aux
            créateurs n'est pas encore automatisé.
          </p>
        )}

        <div className="px-4 space-y-4 pb-4">
          <h2 className="text-lg font-bold">Mes dernières vidéos</h2>
          {piUid ? (
            <VideoList query={{ owner: piUid, sort: "recent", limit: 10 }} emptyMessage="Vous n'avez pas encore publié de vidéo." showUploadCta />
          ) : null}
        </div>

        {piUid && (
          <div className="px-4 space-y-4 pb-4">
            <h2 className="text-lg font-bold">Mes publications et prières</h2>
            <PostFeed kind="post" author={piUid} composer={false} emptyMessage="Vous n'avez rien publié. Rendez-vous dans Communauté pour partager." />
          </div>
        )}
      </main>

      <MobileNav />
    </div>
  )
}

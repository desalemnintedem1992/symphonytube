"use client"

import { useCallback, useEffect, useState } from "react"
import { Ban, Flag, MessageCircle, MoreVertical, Settings, Share2 } from "lucide-react"
import Link from "next/link"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { FollowButton } from "@/components/follow-button"
import { ReportDialog } from "@/components/report-dialog"
import { useToast } from "@/hooks/use-toast"
import { usePiAuth } from "@/contexts/pi-auth-context"
import { apiFetch } from "@/lib/client-api"
import type { UserDTO } from "@/lib/social-types"
import { formatViews, type ChannelDTO } from "@/lib/video-types"

export function ChannelHeader({ channelId }: { channelId: string }) {
  const { piUid, piUsername, piAccessToken } = usePiAuth()
  const { toast } = useToast()
  const [channel, setChannel] = useState<ChannelDTO | null>(null)
  const [user, setUser] = useState<UserDTO | null>(null)
  const [reporting, setReporting] = useState(false)

  const load = useCallback(() => {
    apiFetch<{ channel: ChannelDTO }>(`/api/channels/${encodeURIComponent(channelId)}`)
      .then((d) => setChannel(d.channel))
      .catch(() => setChannel(null))
    apiFetch<{ user: UserDTO }>(`/api/users/${encodeURIComponent(channelId)}`, { token: piAccessToken })
      .then((d) => setUser(d.user))
      .catch(() => setUser(null))
  }, [channelId, piAccessToken])

  useEffect(load, [load])

  const isOwn = piUid !== null && piUid === channelId
  const name = user?.username ?? channel?.username ?? (isOwn ? piUsername : null) ?? "Chaîne"

  const handleShare = async () => {
    const url = window.location.href
    try {
      if (navigator.share) await navigator.share({ title: name, url })
      else {
        await navigator.clipboard.writeText(url)
        toast({ title: "Lien copié" })
      }
    } catch {}
  }

  const toggleBlock = async () => {
    if (!piAccessToken || !user) return
    try {
      const res = await apiFetch<{ user: UserDTO }>(`/api/users/${channelId}/block`, { method: user.isBlocked ? "DELETE" : "POST", token: piAccessToken })
      setUser(res.user)
      toast({ title: res.user.isBlocked ? "Utilisateur bloqué" : "Utilisateur débloqué" })
    } catch (e) {
      toast({ title: "Action impossible", description: e instanceof Error ? e.message : "Erreur", variant: "destructive" })
    }
  }

  return (
    <div>
      <div className="h-32 bg-gradient-to-r from-primary to-accent" />
      <div className="px-4 -mt-12 space-y-4">
        <div className="flex items-end gap-4">
          <Avatar className="w-24 h-24 border-4 border-background">
            <AvatarFallback className="text-3xl">{name[0]?.toUpperCase()}</AvatarFallback>
          </Avatar>
          <div className="flex-1 pb-2 min-w-0">
            <h1 className="text-xl font-bold truncate">{name}</h1>
            <p className="text-sm text-muted-foreground">
              {user?.followers ?? 0} abonné{(user?.followers ?? 0) > 1 ? "s" : ""} • {user?.following ?? 0} abonnement{(user?.following ?? 0) > 1 ? "s" : ""}
            </p>
            <p className="text-xs text-muted-foreground">
              {channel?.videoCount ?? 0} vidéo{(channel?.videoCount ?? 0) > 1 ? "s" : ""} • {formatViews(channel?.totalViews ?? 0)} vues
            </p>
          </div>
        </div>

        {user?.bio && <p className="text-sm whitespace-pre-line">{user.bio}</p>}
        {user?.followsMe && !isOwn && <p className="text-xs text-muted-foreground">Cette personne vous suit</p>}

        <div className="flex gap-2">
          {isOwn ? (
            <Link href="/my-videos" className="flex-1">
              <Button variant="outline" className="w-full bg-transparent">
                <Settings className="w-4 h-4 mr-2" />
                Gérer mes vidéos
              </Button>
            </Link>
          ) : (
            <>
              <div className="flex-1 [&>button]:w-full">
                <FollowButton uid={channelId} initialFollowing={user?.isFollowing} size="default" onChange={setUser} />
              </div>
              <Link href={`/messages/${channelId}`} className="flex-1">
                <Button variant="outline" className="w-full bg-transparent">
                  <MessageCircle className="w-4 h-4 mr-2" />
                  Écrire
                </Button>
              </Link>
            </>
          )}
          <Button variant="outline" size="icon" className="bg-transparent" onClick={handleShare} aria-label="Partager">
            <Share2 className="w-4 h-4" />
          </Button>
          {!isOwn && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="icon" className="bg-transparent" aria-label="Plus d'options">
                  <MoreVertical className="w-4 h-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => setReporting(true)}>
                  <Flag className="w-4 h-4 mr-2" />
                  Signaler
                </DropdownMenuItem>
                <DropdownMenuItem className="text-destructive" onClick={toggleBlock}>
                  <Ban className="w-4 h-4 mr-2" />
                  {user?.isBlocked ? "Débloquer" : "Bloquer"}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>

      <ReportDialog open={reporting} onClose={() => setReporting(false)} targetType="user" targetId={channelId} label={name} />
    </div>
  )
}

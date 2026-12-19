"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { VideoPlayer } from "@/components/video-player"
import { VideoInfo } from "@/components/video-info"
import { PremiumGate } from "@/components/premium-gate"
import { CommentSection } from "@/components/comment-section"
import { RecommendedVideos } from "@/components/recommended-videos"
import { apiFetch } from "@/lib/client-api"
import { usePiAuth } from "@/contexts/pi-auth-context"
import type { AccessDTO } from "@/lib/premium-shared"
import type { VideoDTO } from "@/lib/video-types"

export function WatchView({ videoId }: { videoId: string }) {
  const { piAccessToken } = usePiAuth()
  const [video, setVideo] = useState<VideoDTO | null>(null)
  const [access, setAccess] = useState<AccessDTO | null>(null)
  const [state, setState] = useState<"loading" | "ready" | "missing">("loading")

  const loadAccess = useCallback(() => {
    return apiFetch<{ access: AccessDTO }>(`/api/videos/${videoId}/access`, { token: piAccessToken })
      .then((data) => setAccess(data.access))
      .catch(() => setAccess(null))
  }, [videoId, piAccessToken])

  useEffect(() => {
    let cancelled = false
    setState("loading")
    setAccess(null)
    apiFetch<{ video: VideoDTO }>(`/api/videos/${videoId}`, { token: piAccessToken })
      .then(async (data) => {
        if (cancelled) return
        setVideo(data.video)
        if (data.video.premium) await loadAccess()
        if (!cancelled) setState("ready")
      })
      .catch(() => !cancelled && setState("missing"))
    return () => {
      cancelled = true
    }
  }, [videoId, piAccessToken, loadAccess])

  if (state === "loading") return <p className="p-8 text-center text-sm text-muted-foreground">Chargement...</p>

  if (state === "missing" || !video) {
    return (
      <div className="p-8 text-center space-y-4">
        <p className="text-muted-foreground">Cette vidéo n'existe pas ou n'est plus disponible.</p>
        <Link href="/">
          <Button>Retour à l'accueil</Button>
        </Link>
      </div>
    )
  }

  // Vidéo premium : on lit via l'URL signée renvoyée par le serveur, ou on affiche l'écran d'abonnement.
  const locked = video.premium && (!access || !access.allowed)
  const playable: VideoDTO = video.premium && access?.streamUrl ? { ...video, streamUrl: access.streamUrl } : video

  return (
    <main className="space-y-4">
      {locked ? (
        access ? (
          <PremiumGate video={video} access={access} onUnlocked={loadAccess} />
        ) : (
          <p className="p-8 text-center text-sm text-muted-foreground">Vérification de l'accès...</p>
        )
      ) : (
        <VideoPlayer video={playable} />
      )}
      <div className="px-4 space-y-6">
        <VideoInfo video={playable} />
        <CommentSection videoId={video.id} videoOwnerUid={video.ownerUid} />
        <RecommendedVideos currentVideoId={video.id} />
      </div>
    </main>
  )
}

"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { Heart, Share2, Volume2, VolumeX } from "lucide-react"
import { Button } from "@/components/ui/button"
import { DonationModal } from "@/components/donation-modal"
import { useVideos } from "@/hooks/use-videos"
import { useToast } from "@/hooks/use-toast"
import { usePiAuth } from "@/contexts/pi-auth-context"
import { formatViews, type VideoDTO } from "@/lib/video-types"

function ShortItem({ video, muted, onToggleMute }: { video: VideoDTO; muted: boolean; onToggleMute: () => void }) {
  const ref = useRef<HTMLVideoElement>(null)
  const sectionRef = useRef<HTMLElement>(null)
  const counted = useRef(false)
  const { piUid } = usePiAuth()
  const { toast } = useToast()
  const [showDonation, setShowDonation] = useState(false)

  // Lecture automatique uniquement quand le short est bien visible à l'écran.
  useEffect(() => {
    const section = sectionRef.current
    const el = ref.current
    if (!section || !el) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && entry.intersectionRatio >= 0.7) {
          el.play().catch(() => undefined)
        } else {
          el.pause()
          el.currentTime = 0
        }
      },
      { threshold: [0, 0.7, 1] },
    )
    observer.observe(section)
    return () => observer.disconnect()
  }, [])

  const handleShare = async () => {
    const url = `${window.location.origin}/watch/${video.id}`
    try {
      if (navigator.share) await navigator.share({ title: video.title, url })
      else {
        await navigator.clipboard.writeText(url)
        toast({ title: "Lien copié" })
      }
    } catch {}
  }

  const canDonate = video.enableDonations && piUid !== video.ownerUid

  return (
    <section ref={sectionRef} className="relative h-full w-full snap-start snap-always bg-black flex items-center justify-center">
      {video.premium && (
        <Link
          href={`/watch/${video.id}`}
          className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-black/70 p-6 text-center text-white"
        >
          <span className="text-3xl">🔒</span>
          <span className="font-semibold">Contenu premium</span>
          <span className="text-sm text-white/80">Touchez pour voir l'essai gratuit ou l'abonnement</span>
        </Link>
      )}
      <video
        ref={ref}
        src={video.premium ? undefined : video.streamUrl}
        poster={video.thumbnailUrl ?? undefined}
        className="h-full w-full object-contain"
        loop
        muted={muted}
        playsInline
        preload="metadata"
        onTimeUpdate={(e) => {
          if (!counted.current && e.currentTarget.currentTime >= 3) {
            counted.current = true
            fetch(`/api/videos/${video.id}/view`, { method: "POST" }).catch(() => undefined)
          }
        }}
        onClick={(e) => (e.currentTarget.paused ? e.currentTarget.play() : e.currentTarget.pause())}
      />

      <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-black/80 to-transparent text-white pointer-events-none">
        <div className="pr-16 space-y-1 pointer-events-auto">
          <Link href={`/channel/${video.ownerUid}`} className="font-semibold text-sm">
            @{video.ownerUsername}
          </Link>
          <p className="text-sm line-clamp-2">{video.title}</p>
          <p className="text-xs text-white/70">{formatViews(video.views)} vues</p>
        </div>
      </div>

      <div className="absolute right-3 bottom-20 flex flex-col items-center gap-4">
        <Button variant="ghost" size="icon" className="text-white bg-black/40 hover:bg-black/60 rounded-full" onClick={onToggleMute} aria-label={muted ? "Activer le son" : "Couper le son"}>
          {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
        </Button>
        {canDonate && (
          <Button variant="ghost" size="icon" className="text-white bg-black/40 hover:bg-black/60 rounded-full" onClick={() => setShowDonation(true)} aria-label="Faire un don en Pi">
            <Heart className="w-5 h-5" />
          </Button>
        )}
        {video.allowShare && (
          <Button variant="ghost" size="icon" className="text-white bg-black/40 hover:bg-black/60 rounded-full" onClick={handleShare} aria-label="Partager">
            <Share2 className="w-5 h-5" />
          </Button>
        )}
      </div>

      <DonationModal
        isOpen={showDonation}
        onClose={() => setShowDonation(false)}
        recipient={{ name: video.ownerUsername, avatar: "" }}
        videoTitle={video.title}
        videoId={video.id}
      />
    </section>
  )
}

export function ShortsPlayer() {
  const { videos, loading, error } = useVideos({ short: true, sort: "recent", limit: 30 })
  const [muted, setMuted] = useState(true)

  if (loading) return <p className="p-8 text-center text-sm text-muted-foreground">Chargement des shorts...</p>
  if (error) return <p className="p-8 text-center text-sm text-destructive">{error}</p>
  if (videos.length === 0) {
    return (
      <div className="p-8 text-center space-y-4 text-muted-foreground">
        <p>Aucun short pour le moment.</p>
        <p className="text-xs">Les vidéos de moins de 2 minutes apparaissent ici automatiquement.</p>
        <Link href="/upload">
          <Button>Téléverser une vidéo</Button>
        </Link>
      </div>
    )
  }

  return (
    <div className="h-full overflow-y-scroll snap-y snap-mandatory">
      {videos.map((video) => (
        <ShortItem key={video.id} video={video} muted={muted} onToggleMute={() => setMuted((m) => !m)} />
      ))}
    </div>
  )
}

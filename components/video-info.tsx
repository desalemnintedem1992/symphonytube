"use client"

import { useState } from "react"
import Link from "next/link"
import { Share2, Download, Flag, Heart, Edit, Send } from "lucide-react"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { DonationModal } from "@/components/donation-modal"
import { FollowButton } from "@/components/follow-button"
import { ReactionBar } from "@/components/reaction-bar"
import { ReportDialog } from "@/components/report-dialog"
import { SendPrivatelyDialog } from "@/components/send-privately-dialog"
import { useToast } from "@/hooks/use-toast"
import { usePiAuth } from "@/contexts/pi-auth-context"
import { categoryLabel, formatViews, timeAgo, type VideoDTO } from "@/lib/video-types"


export function VideoInfo({ video }: { video: VideoDTO }) {
  const { piUid } = usePiAuth()
  const { toast } = useToast()
  const [showDonation, setShowDonation] = useState(false)
  const [showFullDescription, setShowFullDescription] = useState(false)
  const [showSend, setShowSend] = useState(false)
  const [reporting, setReporting] = useState(false)

  const isOwner = piUid !== null && piUid === video.ownerUid

  const handleShare = async () => {
    const url = `${window.location.origin}/watch/${video.id}`
    try {
      if (navigator.share) {
        await navigator.share({ title: video.title, url })
      } else {
        await navigator.clipboard.writeText(url)
        toast({ title: "Lien copié", description: "Le lien de la vidéo est dans votre presse-papiers." })
      }
    } catch {
      // partage annulé par l'utilisateur
    }
  }

  const description = video.description || "Aucune description."
  const isLong = description.length > 200

  return (
    <>
      <div className="space-y-4">
        <div className="space-y-2">
          <h1 className="text-xl font-bold text-balance leading-tight">{video.title}</h1>
          <div className="flex items-center gap-2 text-sm text-muted-foreground flex-wrap">
            <span>{formatViews(video.views)} vues</span>
            <span>•</span>
            <span>{timeAgo(video.createdAt)}</span>
            <span>•</span>
            <span>{categoryLabel(video.category)}</span>
          </div>
        </div>

        <ReactionBar targetType="video" targetId={video.id} />

        <div className="flex items-center gap-2 flex-wrap">
          <Button variant="outline" size="sm" className="h-9 bg-transparent" onClick={() => setShowSend(true)}>
            <Send className="w-4 h-4 mr-1" />
            Envoyer en privé
          </Button>

          {video.allowShare && (
            <Button variant="outline" size="sm" className="h-9 bg-transparent" onClick={handleShare}>
              <Share2 className="w-4 h-4 mr-1" />
              Partager
            </Button>
          )}

          {video.allowDownload && (
            <a href={`${video.streamUrl}${video.streamUrl.includes("?") ? "&" : "?"}download=1`} download>
              <Button variant="outline" size="sm" className="h-9 bg-transparent">
                <Download className="w-4 h-4 mr-1" />
                Télécharger
              </Button>
            </a>
          )}

          {isOwner && (
            <Link href={`/video/${video.id}/edit`}>
              <Button variant="outline" size="sm" className="h-9 bg-transparent">
                <Edit className="w-4 h-4 mr-1" />
                Modifier
              </Button>
            </Link>
          )}

          {!isOwner && (
            <Button variant="ghost" size="sm" className="h-9" onClick={() => setReporting(true)}>
              <Flag className="w-4 h-4 mr-1" />
              Signaler
            </Button>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 p-4 rounded-xl bg-muted/50">
          <Link href={`/channel/${video.ownerUid}`} className="flex items-center gap-3 flex-1 min-w-0">
            <Avatar className="w-10 h-10">
              <AvatarFallback>{video.ownerUsername[0]?.toUpperCase()}</AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-sm truncate">{video.ownerUsername}</p>
              <p className="text-xs text-muted-foreground">Voir la chaîne</p>
            </div>
          </Link>
          <FollowButton uid={video.ownerUid} />
        </div>

        {video.enableDonations && !isOwner && (
          <Button className="w-full" size="lg" onClick={() => setShowDonation(true)}>
            <Heart className="w-4 h-4 mr-2" />
            Soutenir avec un don en π
          </Button>
        )}

        <div className="p-4 rounded-xl bg-muted/50 space-y-2">
          <p className={`text-sm whitespace-pre-line ${showFullDescription ? "" : "line-clamp-3"}`}>{description}</p>
          {isLong && (
            <Button variant="ghost" size="sm" className="h-auto p-0 text-primary" onClick={() => setShowFullDescription((v) => !v)}>
              {showFullDescription ? "Voir moins" : "Voir plus"}
            </Button>
          )}
        </div>
      </div>

      <SendPrivatelyDialog open={showSend} onClose={() => setShowSend(false)} videoId={video.id} title={video.title} />
      <ReportDialog open={reporting} onClose={() => setReporting(false)} targetType="video" targetId={video.id} label="cette vidéo" />

      <DonationModal
        isOpen={showDonation}
        onClose={() => setShowDonation(false)}
        recipient={{ name: video.ownerUsername, avatar: "" }}
        videoTitle={video.title}
        videoId={video.id}
      />
    </>
  )
}

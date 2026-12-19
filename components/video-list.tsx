"use client"

import Link from "next/link"
import { VideoCard } from "@/components/video-card"
import { Button } from "@/components/ui/button"
import { useVideos, type VideoQuery } from "@/hooks/use-videos"
import { toCardProps } from "@/lib/video-types"

interface VideoListProps {
  query?: VideoQuery
  emptyMessage?: string
  showUploadCta?: boolean
}

export function VideoList({ query, emptyMessage = "Aucune vidéo pour le moment.", showUploadCta = false }: VideoListProps) {
  const { videos, loading, error, reload } = useVideos(query)

  if (loading) return <p className="text-sm text-muted-foreground py-8 text-center">Chargement des vidéos...</p>

  if (error) {
    return (
      <div className="text-center py-8 space-y-3">
        <p className="text-sm text-destructive">{error}</p>
        <Button variant="outline" size="sm" onClick={reload}>
          Réessayer
        </Button>
      </div>
    )
  }

  if (videos.length === 0) {
    return (
      <div className="text-center py-10 space-y-4 text-muted-foreground">
        <p>{emptyMessage}</p>
        {showUploadCta && (
          <Link href="/upload">
            <Button>Téléverser une vidéo</Button>
          </Link>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {videos.map((video) => (
        <VideoCard key={video.id} video={toCardProps(video)} />
      ))}
    </div>
  )
}

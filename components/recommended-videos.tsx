"use client"

import { VideoList } from "@/components/video-list"

interface RecommendedVideosProps {
  currentVideoId: string
}

export function RecommendedVideos({ currentVideoId }: RecommendedVideosProps) {
  return (
    <div className="space-y-4 pb-4">
      <h3 className="text-lg font-semibold">Autres vidéos</h3>
      <VideoList query={{ exclude: currentVideoId, limit: 8, sort: "recent" }} emptyMessage="Pas d'autre vidéo pour le moment." />
    </div>
  )
}

import Link from "next/link"
import { Play } from "lucide-react"

interface VideoCardProps {
  video: {
    id: string
    title: string
    thumbnail: string
    duration: string
    channel: string
    views: string
    uploadedAt: string
    isLive?: boolean
  }
}

export function VideoCard({ video }: VideoCardProps) {
  return (
    <Link href={`/watch/${video.id}`} className="flex gap-3 group">
      <div className="relative flex-shrink-0 w-40 aspect-video rounded-lg overflow-hidden bg-muted">
        <img
          src={video.thumbnail || "/placeholder.svg"}
          alt={video.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
        {video.isLive ? (
          <span className="absolute top-2 left-2 px-2 py-0.5 text-xs font-bold bg-destructive text-destructive-foreground rounded">
            LIVE
          </span>
        ) : (
          <span className="absolute bottom-2 right-2 px-2 py-0.5 text-xs font-semibold bg-black/80 text-white rounded">
            {video.duration}
          </span>
        )}
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/20">
          <div className="w-10 h-10 flex items-center justify-center bg-white/90 rounded-full">
            <Play className="w-5 h-5 text-primary ml-0.5" fill="currentColor" />
          </div>
        </div>
      </div>

      <div className="flex-1 min-w-0 space-y-1">
        <h4 className="font-semibold text-sm leading-snug line-clamp-2 text-balance">{video.title}</h4>
        <p className="text-xs text-muted-foreground">{video.channel}</p>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>{video.views} vues</span>
          <span>•</span>
          <span>{video.uploadedAt}</span>
        </div>
      </div>
    </Link>
  )
}

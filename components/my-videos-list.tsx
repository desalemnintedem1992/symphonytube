"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { Edit, Eye, MessageCircle, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { usePiAuth } from "@/contexts/pi-auth-context"
import { useToast } from "@/hooks/use-toast"
import { apiFetch } from "@/lib/client-api"
import { PLACEHOLDER_THUMB, categoryLabel, formatDuration, formatViews, timeAgo, type VideoDTO } from "@/lib/video-types"

export function MyVideosList() {
  const { piAccessToken } = usePiAuth()
  const { toast } = useToast()
  const [videos, setVideos] = useState<VideoDTO[]>([])
  const [loading, setLoading] = useState(true)
  const [toDelete, setToDelete] = useState<VideoDTO | null>(null)

  const load = useCallback(async () => {
    if (!piAccessToken) return
    try {
      const data = await apiFetch<{ videos: VideoDTO[] }>("/api/me/videos", { token: piAccessToken })
      setVideos(data.videos)
    } catch (e) {
      toast({ title: "Chargement impossible", description: e instanceof Error ? e.message : "Erreur", variant: "destructive" })
    } finally {
      setLoading(false)
    }
  }, [piAccessToken, toast])

  useEffect(() => {
    load()
  }, [load])

  const confirmDelete = async () => {
    if (!toDelete || !piAccessToken) return
    try {
      await apiFetch(`/api/videos/${toDelete.id}`, { method: "DELETE", token: piAccessToken })
      setVideos((prev) => prev.filter((v) => v.id !== toDelete.id))
      toast({ title: "Vidéo supprimée" })
    } catch (e) {
      toast({ title: "Suppression impossible", description: e instanceof Error ? e.message : "Erreur", variant: "destructive" })
    } finally {
      setToDelete(null)
    }
  }

  if (loading) return <p className="text-sm text-muted-foreground text-center py-8">Chargement...</p>

  if (videos.length === 0) {
    return (
      <div className="text-center py-12 space-y-4 text-muted-foreground">
        <p>Vous n'avez pas encore publié de vidéo.</p>
        <Link href="/upload">
          <Button>Téléverser ma première vidéo</Button>
        </Link>
      </div>
    )
  }

  return (
    <>
      <div className="space-y-4">
        {videos.map((video) => (
          <div key={video.id} className="flex gap-3 p-3 rounded-xl border bg-card">
            <Link href={`/watch/${video.id}`} className="relative w-32 flex-shrink-0 aspect-video rounded-lg overflow-hidden bg-muted">
              <img src={video.thumbnailUrl ?? PLACEHOLDER_THUMB} alt={video.title} className="w-full h-full object-cover" />
              <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/80 text-white text-[10px]">
                {formatDuration(video.duration)}
              </span>
            </Link>

            <div className="flex-1 min-w-0 space-y-1">
              <h3 className="font-semibold text-sm line-clamp-2 leading-snug">{video.title}</h3>
              <p className="text-xs text-muted-foreground">
                {categoryLabel(video.category)} • {timeAgo(video.createdAt)}
                {video.isShort && " • Short"}
              </p>
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Eye className="w-3 h-3" />
                  {formatViews(video.views)}
                </span>
                <span className="flex items-center gap-1">
                  <MessageCircle className="w-3 h-3" />
                  {video.commentCount}
                </span>
                <span className={video.status === "ready" ? "text-green-600" : "text-amber-600"}>
                  {video.status === "ready" ? "Publiée" : "Envoi incomplet"}
                </span>
              </div>
              <div className="flex gap-2 pt-1">
                <Link href={`/video/${video.id}/edit`}>
                  <Button variant="outline" size="sm" className="h-8 bg-transparent">
                    <Edit className="w-3 h-3 mr-1" />
                    Modifier
                  </Button>
                </Link>
                <Button variant="outline" size="sm" className="h-8 bg-transparent text-destructive" onClick={() => setToDelete(video)}>
                  <Trash2 className="w-3 h-3 mr-1" />
                  Supprimer
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <AlertDialog open={toDelete !== null} onOpenChange={(open) => !open && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer cette vidéo ?</AlertDialogTitle>
            <AlertDialogDescription>
              « {toDelete?.title} » et ses commentaires seront définitivement supprimés. Cette action est irréversible.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete}>Supprimer</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

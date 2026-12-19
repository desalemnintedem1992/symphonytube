"use client"

import { useCallback, useEffect, useState } from "react"
import { MessageCircle, MoreVertical, Trash2 } from "lucide-react"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { usePiAuth } from "@/contexts/pi-auth-context"
import { useToast } from "@/hooks/use-toast"
import { apiFetch } from "@/lib/client-api"
import { timeAgo, type CommentDTO } from "@/lib/video-types"

interface CommentSectionProps {
  /** Identifiant de la cible des commentaires (vidéo ou publication). */
  videoId: string
  /** Propriétaire du contenu : peut supprimer n'importe quel commentaire. */
  videoOwnerUid: string
  /** Point d'API des commentaires (par défaut : ceux d'une vidéo). */
  basePath?: string
  compact?: boolean
}

export function CommentSection({ videoId, videoOwnerUid, basePath, compact = false }: CommentSectionProps) {
  const base = basePath ?? `/api/videos/${videoId}/comments`
  const { piAccessToken, piUid } = usePiAuth()
  const { toast } = useToast()
  const [comments, setComments] = useState<CommentDTO[]>([])
  const [newComment, setNewComment] = useState("")
  const [loading, setLoading] = useState(true)
  const [posting, setPosting] = useState(false)

  const load = useCallback(async () => {
    try {
      const data = await apiFetch<{ comments: CommentDTO[] }>(base, { token: piAccessToken })
      setComments(data.comments)
    } catch {
      // la liste reste vide en cas d'erreur
    } finally {
      setLoading(false)
    }
  }, [base, piAccessToken])

  useEffect(() => {
    load()
  }, [load])

  const handlePost = async () => {
    const content = newComment.trim()
    if (!content || !piAccessToken) return
    setPosting(true)
    try {
      const { comment } = await apiFetch<{ comment: CommentDTO }>(base, {
        method: "POST",
        token: piAccessToken,
        body: JSON.stringify({ content }),
      })
      setComments((prev) => (basePath ? [...prev, comment] : [comment, ...prev]))
      setNewComment("")
    } catch (e) {
      toast({ title: "Commentaire non publié", description: e instanceof Error ? e.message : "Erreur", variant: "destructive" })
    } finally {
      setPosting(false)
    }
  }

  const handleDelete = async (commentId: string) => {
    if (!piAccessToken) return
    try {
      await apiFetch(`${base}/${commentId}`, { method: "DELETE", token: piAccessToken })
      setComments((prev) => prev.filter((c) => c.id !== commentId))
    } catch (e) {
      toast({ title: "Suppression impossible", description: e instanceof Error ? e.message : "Erreur", variant: "destructive" })
    }
  }

  return (
    <div className="space-y-6">
      <div className={`flex items-center gap-2 ${compact ? "hidden" : ""}`}>
        <MessageCircle className="w-5 h-5" />
        <h3 className="text-lg font-semibold">
          {comments.length} commentaire{comments.length > 1 ? "s" : ""}
        </h3>
      </div>

      <div className="flex gap-3">
        <Avatar className="w-8 h-8 flex-shrink-0">
          <AvatarFallback>V</AvatarFallback>
        </Avatar>
        <div className="flex-1 space-y-2">
          <Textarea
            placeholder="Ajouter un commentaire respectueux..."
            value={newComment}
            maxLength={1000}
            onChange={(e) => setNewComment(e.target.value)}
            rows={2}
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setNewComment("")} disabled={!newComment.trim() || posting}>
              Annuler
            </Button>
            <Button size="sm" onClick={handlePost} disabled={!newComment.trim() || posting}>
              {posting ? "Envoi..." : "Commenter"}
            </Button>
          </div>
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">Chargement des commentaires...</p>
      ) : comments.length === 0 ? (
        <p className="text-sm text-muted-foreground">Soyez le premier à commenter.</p>
      ) : (
        <div className="space-y-4">
          {comments.map((comment) => {
            const canDelete = piUid !== null && (piUid === comment.authorUid || piUid === videoOwnerUid)
            return (
              <div key={comment.id} className="flex gap-3">
                <Avatar className="w-8 h-8 flex-shrink-0">
                  <AvatarFallback>{comment.authorUsername[0]?.toUpperCase()}</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline gap-2">
                        <p className="font-semibold text-sm">{comment.authorUsername}</p>
                        <p className="text-xs text-muted-foreground">{timeAgo(comment.createdAt)}</p>
                      </div>
                      <p className="text-sm mt-1 whitespace-pre-line break-words">{comment.content}</p>
                    </div>
                    {canDelete && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8 flex-shrink-0">
                            <MoreVertical className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem className="text-destructive" onClick={() => handleDelete(comment.id)}>
                            <Trash2 className="w-4 h-4 mr-2" />
                            Supprimer
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

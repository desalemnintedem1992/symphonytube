"use client"

import { useState } from "react"
import Link from "next/link"
import { CheckCircle2, Flag, MessageCircle, MoreVertical, Sparkles, Trash2, Lock } from "lucide-react"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { CommentSection } from "@/components/comment-section"
import { ReactionBar } from "@/components/reaction-bar"
import { ReportDialog } from "@/components/report-dialog"
import { usePiAuth } from "@/contexts/pi-auth-context"
import { useToast } from "@/hooks/use-toast"
import { apiFetch } from "@/lib/client-api"
import { LIMITS_SOCIAL, type PostDTO } from "@/lib/social-types"
import { timeAgo } from "@/lib/video-types"

interface PostCardProps {
  post: PostDTO
  onChange: (post: PostDTO) => void
  onDelete: (id: string) => void
}

export function PostCard({ post, onChange, onDelete }: PostCardProps) {
  const { piAccessToken } = usePiAuth()
  const { toast } = useToast()
  const [showComments, setShowComments] = useState(false)
  const [commentCount, setCommentCount] = useState(post.commentCount)
  const [reporting, setReporting] = useState(false)
  const [answering, setAnswering] = useState(false)
  const [testimony, setTestimony] = useState(post.testimony ?? "")

  const isPrayer = post.kind === "prayer"
  const name = post.authorUsername

  const handleDelete = async () => {
    if (!piAccessToken) return
    try {
      await apiFetch(`/api/posts/${post.id}`, { method: "DELETE", token: piAccessToken })
      onDelete(post.id)
    } catch (e) {
      toast({ title: "Suppression impossible", description: e instanceof Error ? e.message : "Erreur", variant: "destructive" })
    }
  }

  const markAnswered = async () => {
    if (!piAccessToken) return
    try {
      const res = await apiFetch<{ post: PostDTO }>(`/api/posts/${post.id}`, {
        method: "PATCH",
        token: piAccessToken,
        body: JSON.stringify({ answered: true, testimony }),
      })
      onChange(res.post)
      setAnswering(false)
      toast({ title: "Gloire à Dieu !", description: "Ceux qui priaient pour vous ont été prévenus." })
    } catch (e) {
      toast({ title: "Action impossible", description: e instanceof Error ? e.message : "Erreur", variant: "destructive" })
    }
  }

  return (
    <article className={`rounded-xl border bg-card p-4 space-y-3 ${post.answered ? "border-amber-400/60" : ""}`}>
      <div className="flex items-start gap-3">
        {post.authorUid ? (
          <Link href={`/channel/${post.authorUid}`}>
            <Avatar className="w-10 h-10">
              <AvatarFallback>{name[0]?.toUpperCase()}</AvatarFallback>
            </Avatar>
          </Link>
        ) : (
          <Avatar className="w-10 h-10">
            <AvatarFallback>
              <Lock className="w-4 h-4" />
            </AvatarFallback>
          </Avatar>
        )}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            {post.authorUid ? (
              <Link href={`/channel/${post.authorUid}`} className="font-semibold text-sm hover:underline">
                {name}
              </Link>
            ) : (
              <span className="font-semibold text-sm">{name}</span>
            )}
            {post.isMine && post.anonymous && <span className="text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground">Anonyme pour les autres</span>}
            <span className="text-xs text-muted-foreground">{timeAgo(post.createdAt)}</span>
          </div>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Plus d'options">
              <MoreVertical className="w-4 h-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {post.isMine ? (
              <DropdownMenuItem className="text-destructive" onClick={handleDelete}>
                <Trash2 className="w-4 h-4 mr-2" />
                Supprimer
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem onClick={() => setReporting(true)}>
                <Flag className="w-4 h-4 mr-2" />
                Signaler
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <p className="text-sm whitespace-pre-line break-words">{post.content}</p>

      {post.answered && (
        <div className="rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-300/50 p-3 space-y-1">
          <p className="text-sm font-semibold flex items-center gap-1.5 text-amber-700 dark:text-amber-400">
            <Sparkles className="w-4 h-4" />
            Prière exaucée !
          </p>
          {post.testimony && <p className="text-sm whitespace-pre-line">{post.testimony}</p>}
        </div>
      )}

      <div className="flex items-center justify-between gap-2 flex-wrap">
        <ReactionBar targetType="post" targetId={post.id} kind={post.kind} initial={post.reactions} />
        <Button variant="ghost" size="sm" className="h-8" onClick={() => setShowComments((v) => !v)}>
          <MessageCircle className="w-4 h-4 mr-1" />
          {commentCount > 0 ? commentCount : ""}
        </Button>
      </div>

      {isPrayer && post.isMine && !post.answered && (
        <Button variant="outline" size="sm" className="w-full bg-transparent" onClick={() => setAnswering(true)}>
          <CheckCircle2 className="w-4 h-4 mr-2" />
          Marquer comme exaucée
        </Button>
      )}

      {showComments && (
        <div className="pt-2 border-t">
          <CommentSection videoId={post.id} videoOwnerUid={post.isMine ? "" : (post.authorUid ?? "")} basePath={`/api/posts/${post.id}/comments`} compact />
        </div>
      )}

      <ReportDialog open={reporting} onClose={() => setReporting(false)} targetType="post" targetId={post.id} label="cette publication" />

      <Dialog open={answering} onOpenChange={setAnswering}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Prière exaucée 🎉</DialogTitle>
            <DialogDescription>Partagez votre témoignage (facultatif). Ceux qui ont prié pour vous seront prévenus.</DialogDescription>
          </DialogHeader>
          <Textarea rows={4} maxLength={LIMITS_SOCIAL.TESTIMONY} placeholder="Racontez ce que Dieu a fait..." value={testimony} onChange={(e) => setTestimony(e.target.value)} />
          <Button onClick={markAnswered}>Partager la bonne nouvelle</Button>
        </DialogContent>
      </Dialog>
    </article>
  )
}

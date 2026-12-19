"use client"

import { useCallback, useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { PostCard } from "@/components/post-card"
import { PostComposer } from "@/components/post-composer"
import { usePiAuth } from "@/contexts/pi-auth-context"
import { apiFetch } from "@/lib/client-api"
import type { PostDTO, PostKind } from "@/lib/social-types"

interface PostFeedProps {
  kind: PostKind
  following?: boolean
  author?: string
  composer?: boolean
  emptyMessage: string
}

export function PostFeed({ kind, following = false, author, composer = true, emptyMessage }: PostFeedProps) {
  const { piAccessToken } = usePiAuth()
  const [posts, setPosts] = useState<PostDTO[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [hasMore, setHasMore] = useState(false)

  const load = useCallback(
    async (before?: string) => {
      const params = new URLSearchParams({ kind, limit: "20" })
      if (following) params.set("following", "1")
      if (author) params.set("author", author)
      if (before) params.set("before", before)
      try {
        const res = await apiFetch<{ posts: PostDTO[] }>(`/api/posts?${params}`, { token: piAccessToken })
        setPosts((prev) => (before ? [...prev, ...res.posts] : res.posts))
        setHasMore(res.posts.length === 20)
        setError(null)
      } catch (e) {
        setError(e instanceof Error ? e.message : "Erreur de chargement")
      } finally {
        setLoading(false)
      }
    },
    [kind, following, author, piAccessToken],
  )

  useEffect(() => {
    setLoading(true)
    load()
  }, [load])

  return (
    <div className="space-y-4">
      {composer && !following && <PostComposer kind={kind} onCreated={(p) => setPosts((prev) => [p, ...prev])} />}

      {loading ? (
        <p className="text-sm text-muted-foreground text-center py-8">Chargement...</p>
      ) : error ? (
        <div className="text-center py-6 space-y-3">
          <p className="text-sm text-destructive">{error}</p>
          <Button variant="outline" size="sm" onClick={() => load()}>
            Réessayer
          </Button>
        </div>
      ) : posts.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-8">{emptyMessage}</p>
      ) : (
        <>
          {posts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              onChange={(updated) => setPosts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)))}
              onDelete={(id) => setPosts((prev) => prev.filter((p) => p.id !== id))}
            />
          ))}
          {hasMore && (
            <Button variant="outline" className="w-full bg-transparent" onClick={() => load(posts[posts.length - 1]?.createdAt)}>
              Voir plus
            </Button>
          )}
        </>
      )}
    </div>
  )
}

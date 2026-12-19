"use client"

import { useCallback, useEffect, useState } from "react"
import { apiFetch } from "@/lib/client-api"
import { usePiAuth } from "@/contexts/pi-auth-context"
import type { VideoDTO } from "@/lib/video-types"

export interface VideoQuery {
  q?: string
  owner?: string
  category?: string
  short?: boolean
  sort?: "recent" | "views"
  limit?: number
  exclude?: string
  /** Uniquement les vidéos des chaînes suivies (nécessite d'être connecté). */
  following?: boolean
}

/** Liste publique de vidéos prêtes, rechargée quand les paramètres changent. */
export function useVideos(query: VideoQuery = {}) {
  const [videos, setVideos] = useState<VideoDTO[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const { piAccessToken } = usePiAuth()
  const key = JSON.stringify(query)

  const load = useCallback(async () => {
    const q = JSON.parse(key) as VideoQuery
    const params = new URLSearchParams()
    if (q.q) params.set("q", q.q)
    if (q.owner) params.set("owner", q.owner)
    if (q.category && q.category !== "all") params.set("category", q.category)
    if (q.short) params.set("short", "1")
    if (q.following) params.set("following", "1")
    if (q.sort) params.set("sort", q.sort)
    params.set("limit", String((q.limit ?? 30) + (q.exclude ? 1 : 0)))
    try {
      setLoading(true)
      const data = await apiFetch<{ videos: VideoDTO[] }>(`/api/videos?${params}`, { token: piAccessToken })
      setVideos(q.exclude ? data.videos.filter((v) => v.id !== q.exclude).slice(0, q.limit ?? 30) : data.videos)
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur de chargement")
    } finally {
      setLoading(false)
    }
  }, [key, piAccessToken])

  useEffect(() => {
    load()
  }, [load])

  return { videos, loading, error, reload: load }
}

"use client"

import { useEffect, useState } from "react"
import { Search } from "lucide-react"
import { Input } from "@/components/ui/input"
import { VideoList } from "@/components/video-list"
import { useRouter } from "next/navigation"

export function SearchResults({ query }: { query: string }) {
  const router = useRouter()
  const [text, setText] = useState(query)
  const [debounced, setDebounced] = useState(query)

  useEffect(() => setText(query), [query])

  useEffect(() => {
    const t = setTimeout(() => {
      setDebounced(text.trim())
      router.replace(text.trim() ? `/search?q=${encodeURIComponent(text.trim())}` : "/search")
    }, 350)
    return () => clearTimeout(t)
  }, [text, router])

  return (
    <div className="space-y-6">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          className="pl-10"
          placeholder="Rechercher une vidéo ou une chaîne..."
          value={text}
          onChange={(e) => setText(e.target.value)}
          autoFocus
        />
      </div>

      {debounced ? (
        <>
          <p className="text-sm text-muted-foreground">Résultats pour « {debounced} »</p>
          <VideoList query={{ q: debounced, limit: 50 }} emptyMessage="Aucun résultat. Essayez un autre mot-clé." />
        </>
      ) : (
        <p className="text-sm text-muted-foreground text-center py-8">Tapez un mot-clé pour rechercher.</p>
      )}
    </div>
  )
}

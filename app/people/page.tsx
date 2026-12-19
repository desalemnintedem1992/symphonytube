"use client"

import { useEffect, useState } from "react"
import { Search } from "lucide-react"
import { AppHeader } from "@/components/app-header"
import { MobileNav } from "@/components/mobile-nav"
import { UserRow } from "@/components/user-row"
import { Input } from "@/components/ui/input"
import { usePiAuth } from "@/contexts/pi-auth-context"
import { apiFetch } from "@/lib/client-api"
import type { UserDTO } from "@/lib/social-types"

export default function PeoplePage() {
  const { piAccessToken } = usePiAuth()
  const [query, setQuery] = useState("")
  const [users, setUsers] = useState<UserDTO[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!piAccessToken) return
    const t = setTimeout(() => {
      setLoading(true)
      apiFetch<{ users: UserDTO[] }>(`/api/users?q=${encodeURIComponent(query.trim())}`, { token: piAccessToken })
        .then((d) => setUsers(d.users))
        .catch(() => setUsers([]))
        .finally(() => setLoading(false))
    }, 300)
    return () => clearTimeout(t)
  }, [query, piAccessToken])

  return (
    <div className="min-h-screen pb-20">
      <AppHeader />

      <main className="px-4 py-6 space-y-4">
        <h1 className="text-2xl font-bold">Personnes</h1>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input className="pl-10" placeholder="Rechercher par pseudo Pi..." value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>

        {!query.trim() && <p className="text-sm text-muted-foreground">Suggestions</p>}

        {loading ? (
          <p className="text-sm text-muted-foreground text-center py-8">Chargement...</p>
        ) : users.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">{query ? "Aucune personne trouvée." : "Personne d'autre n'est encore inscrit. Invitez vos amis !"}</p>
        ) : (
          <div className="space-y-3">
            {users.map((u) => (
              <UserRow key={u.uid} user={u} />
            ))}
          </div>
        )}
      </main>

      <MobileNav />
    </div>
  )
}

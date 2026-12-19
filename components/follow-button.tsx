"use client"

import { useEffect, useState } from "react"
import { UserCheck, UserPlus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { usePiAuth } from "@/contexts/pi-auth-context"
import { useToast } from "@/hooks/use-toast"
import { apiFetch } from "@/lib/client-api"
import type { UserDTO } from "@/lib/social-types"

interface FollowButtonProps {
  uid: string
  initialFollowing?: boolean
  size?: "sm" | "default"
  onChange?: (user: UserDTO) => void
}

export function FollowButton({ uid, initialFollowing, size = "sm", onChange }: FollowButtonProps) {
  const { piAccessToken, piUid } = usePiAuth()
  const { toast } = useToast()
  const [following, setFollowing] = useState<boolean | null>(initialFollowing ?? null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (initialFollowing !== undefined || !piAccessToken || uid === piUid) return
    apiFetch<{ user: UserDTO }>(`/api/users/${uid}`, { token: piAccessToken })
      .then((d) => setFollowing(d.user.isFollowing))
      .catch(() => undefined)
  }, [uid, initialFollowing, piAccessToken, piUid])

  if (!piUid || uid === piUid) return null

  const toggle = async () => {
    if (!piAccessToken || busy) return
    setBusy(true)
    try {
      const res = await apiFetch<{ user: UserDTO }>(`/api/users/${uid}/follow`, {
        method: following ? "DELETE" : "POST",
        token: piAccessToken,
      })
      setFollowing(res.user.isFollowing)
      onChange?.(res.user)
    } catch (e) {
      toast({ title: "Action impossible", description: e instanceof Error ? e.message : "Erreur", variant: "destructive" })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Button size={size} variant={following ? "outline" : "default"} className={following ? "bg-transparent" : ""} onClick={toggle} disabled={busy || following === null}>
      {following ? <UserCheck className="w-4 h-4 mr-1" /> : <UserPlus className="w-4 h-4 mr-1" />}
      {following ? "Abonné" : "S'abonner"}
    </Button>
  )
}

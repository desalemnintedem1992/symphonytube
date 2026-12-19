"use client"

import Link from "next/link"
import { MessageCircle } from "lucide-react"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { FollowButton } from "@/components/follow-button"
import type { UserDTO } from "@/lib/social-types"

export function UserRow({ user }: { user: UserDTO }) {
  return (
    <div className="flex items-center gap-3 p-3 rounded-xl border bg-card">
      <Link href={`/channel/${user.uid}`} className="flex items-center gap-3 flex-1 min-w-0">
        <Avatar className="w-11 h-11">
          <AvatarFallback>{user.username[0]?.toUpperCase()}</AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <p className="font-semibold text-sm truncate">{user.username}</p>
          <p className="text-xs text-muted-foreground truncate">
            {user.bio || `${user.followers} abonné${user.followers > 1 ? "s" : ""} • ${user.videos} vidéo${user.videos > 1 ? "s" : ""}`}
          </p>
        </div>
      </Link>
      <Link href={`/messages/${user.uid}`} aria-label={`Écrire à ${user.username}`}>
        <Button variant="ghost" size="icon" className="h-9 w-9">
          <MessageCircle className="w-4 h-4" />
        </Button>
      </Link>
      <FollowButton uid={user.uid} initialFollowing={user.isFollowing} />
    </div>
  )
}

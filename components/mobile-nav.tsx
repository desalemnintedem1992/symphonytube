"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Home, PlaySquare, Users, MessageCircle, User } from "lucide-react"
import { cn } from "@/lib/utils"
import { useSocial } from "@/contexts/social-context"

export function MobileNav() {
  const pathname = usePathname()
  const { badges } = useSocial()

  const navItems = [
    { href: "/", icon: Home, label: "Accueil", badge: 0 },
    { href: "/videos", icon: PlaySquare, label: "Vidéos", badge: 0 },
    { href: "/community", icon: Users, label: "Communauté", badge: 0 },
    { href: "/messages", icon: MessageCircle, label: "Messages", badge: badges.messages },
    { href: "/profile", icon: User, label: "Profil", badge: 0 },
  ]

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-card border-t border-border">
      <div className="flex items-center justify-around h-16 px-2">
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href)
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "relative flex flex-col items-center justify-center flex-1 h-full gap-1 transition-colors",
                isActive ? "text-primary" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <span className="relative">
                <Icon className="w-5 h-5" />
                {item.badge > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-4 h-4 px-1 rounded-full bg-destructive text-white text-[10px] leading-4 text-center">
                    {item.badge > 9 ? "9+" : item.badge}
                  </span>
                )}
              </span>
              <span className="text-[11px] font-medium">{item.label}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}

"use client"

import { Bell, Clapperboard, Plus, Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ThemeToggle } from "@/components/theme-toggle"
import Link from "next/link"
import { LanguageSelector } from "@/components/language-selector"
import { useSocial } from "@/contexts/social-context"

export function AppHeader() {
  const { badges } = useSocial()

  return (
    <header className="sticky top-0 z-40 w-full bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b border-border">
      <div className="flex items-center justify-between h-16 px-4">
        <Link href="/" className="flex items-center gap-2">
          {/* Téléphone : icône seule (l'en-tête a déjà 6 boutons) ; écrans plus larges : logo complet. */}
          <img src="/logo-icon.svg" alt="Symphonytube" className="h-9 w-9 sm:hidden" />
          <div className="hidden sm:block">
            <img src="/logo-horizontal.svg" alt="Symphonytube" className="h-9 w-auto dark:hidden" />
            <img src="/logo-horizontal-dark.svg" alt="Symphonytube" className="h-9 w-auto hidden dark:block" />
          </div>
        </Link>

        <div className="flex items-center gap-1">
          <Link href="/upload" aria-label="Téléverser une vidéo">
            <Button variant="ghost" size="icon">
              <Plus className="w-5 h-5" />
            </Button>
          </Link>
          <Link href="/shorts" aria-label="Shorts">
            <Button variant="ghost" size="icon">
              <Clapperboard className="w-5 h-5" />
            </Button>
          </Link>
          <Link href="/search" aria-label="Rechercher">
            <Button variant="ghost" size="icon">
              <Search className="w-5 h-5" />
            </Button>
          </Link>
          <Link href="/notifications" aria-label="Notifications" className="relative">
            <Button variant="ghost" size="icon">
              <Bell className="w-5 h-5" />
            </Button>
            {badges.notifications > 0 && (
              <span className="absolute top-1 right-0.5 min-w-4 h-4 px-1 rounded-full bg-destructive text-white text-[10px] leading-4 text-center pointer-events-none">
                {badges.notifications > 9 ? "9+" : badges.notifications}
              </span>
            )}
          </Link>
          <LanguageSelector />
          <ThemeToggle />
        </div>
      </div>
    </header>
  )
}

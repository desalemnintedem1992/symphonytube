"use client"

import { useState } from "react"
import Link from "next/link"
import { Clapperboard, Play, TrendingUp, Upload, Users } from "lucide-react"
import { AppHeader } from "@/components/app-header"
import { MobileNav } from "@/components/mobile-nav"
import { CategoryFilter } from "@/components/category-filter"
import { PiWelcomeDialog } from "@/components/pi-welcome-dialog"
import { VideoList } from "@/components/video-list"
import { Button } from "@/components/ui/button"
import { useVideos } from "@/hooks/use-videos"
import { useSocial } from "@/contexts/social-context"
import { PLACEHOLDER_THUMB, formatViews } from "@/lib/video-types"

export default function HomePage() {
  const [category, setCategory] = useState("all")
  const { videos: top } = useVideos({ sort: "views", limit: 1, category })
  const featured = top[0]
  const { me } = useSocial()

  return (
    <div className="min-h-screen pb-20">
      <PiWelcomeDialog />
      <AppHeader />

      <main className="px-4 py-6 space-y-8">
        <CategoryFilter value={category} onChange={setCategory} />

        {featured ? (
          <Link href={`/watch/${featured.id}`} className="block relative rounded-2xl overflow-hidden group">
            <img
              src={featured.thumbnailUrl ?? PLACEHOLDER_THUMB}
              alt={featured.title}
              className="w-full aspect-video object-cover group-hover:scale-105 transition-transform duration-300"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 p-4 space-y-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary text-primary-foreground text-xs font-semibold">
                <TrendingUp className="w-3 h-3" />À LA UNE
              </div>
              <h2 className="text-white text-xl font-bold text-balance leading-tight">{featured.title}</h2>
              <p className="text-white/80 text-sm">
                {featured.ownerUsername} • {formatViews(featured.views)} vues
              </p>
            </div>
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-16 bg-white/90 rounded-full flex items-center justify-center">
              <Play className="w-8 h-8 text-primary ml-1" fill="currentColor" />
            </div>
          </Link>
        ) : (
          <div className="rounded-2xl bg-gradient-to-br from-primary to-accent p-6 text-primary-foreground space-y-3">
            <h2 className="text-xl font-bold text-balance">Bienvenue sur Symphonytube</h2>
            <p className="text-sm opacity-90">Partagez vos vidéos positives et soutenez les créateurs avec des dons en Pi.</p>
            <Link href="/upload">
              <Button variant="secondary" className="mt-1">
                <Upload className="w-4 h-4 mr-2" />
                Téléverser la première vidéo
              </Button>
            </Link>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <Link href="/shorts" className="flex items-center gap-2 p-3 rounded-xl border bg-card text-sm font-medium">
            <Clapperboard className="w-5 h-5 text-primary" />
            Shorts
          </Link>
          <Link href="/community" className="flex items-center gap-2 p-3 rounded-xl border bg-card text-sm font-medium">
            <Users className="w-5 h-5 text-primary" />
            Communauté & prière
          </Link>
        </div>

        {(me?.following ?? 0) > 0 && (
          <section className="space-y-4">
            <h2 className="text-lg font-bold">Vos abonnements</h2>
            <VideoList query={{ following: true, sort: "recent", limit: 6 }} emptyMessage="Les personnes que vous suivez n'ont pas encore publié de vidéo." />
          </section>
        )}

        <section className="space-y-4">
          <h2 className="text-lg font-bold">Récentes</h2>
          <VideoList query={{ sort: "recent", limit: 12, category }} emptyMessage="Aucune vidéo dans cette catégorie pour le moment." />
        </section>

        <section className="space-y-4">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-primary" />
            Tendances
          </h2>
          <VideoList query={{ sort: "views", limit: 6, category }} emptyMessage="Pas encore de tendances." />
        </section>
      </main>

      <MobileNav />
    </div>
  )
}

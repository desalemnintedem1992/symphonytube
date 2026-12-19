import { AppHeader } from "@/components/app-header"
import { MobileNav } from "@/components/mobile-nav"
import { ShortsPlayer } from "@/components/shorts-player"

export default function ShortsPage() {
  return (
    <div className="min-h-screen pb-20">
      <AppHeader />

      <main className="h-[calc(100vh-4rem-5rem)]">
        <ShortsPlayer />
      </main>

      <MobileNav />
    </div>
  )
}

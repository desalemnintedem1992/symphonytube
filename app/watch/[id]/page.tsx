import { AppHeader } from "@/components/app-header"
import { MobileNav } from "@/components/mobile-nav"
import { WatchView } from "@/components/watch-view"

export default async function WatchPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  return (
    <div className="min-h-screen pb-20">
      <AppHeader />
      <WatchView videoId={id} />
      <MobileNav />
    </div>
  )
}

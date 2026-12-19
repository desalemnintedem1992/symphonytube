import { AppHeader } from "@/components/app-header"
import { MobileNav } from "@/components/mobile-nav"
import { VideoEditForm } from "@/components/video-edit-form"
import { ArrowLeft } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"

export default async function VideoEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  return (
    <div className="min-h-screen pb-20">
      <AppHeader />

      <main className="px-4 py-6 space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/my-videos">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="w-5 h-5" />
            </Button>
          </Link>
          <h1 className="text-2xl font-bold">Modifier la vidéo</h1>
        </div>

        <VideoEditForm videoId={id} />
      </main>

      <MobileNav />
    </div>
  )
}

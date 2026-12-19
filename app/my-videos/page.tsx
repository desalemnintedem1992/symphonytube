import { AppHeader } from "@/components/app-header"
import { MobileNav } from "@/components/mobile-nav"
import { MyVideosList } from "@/components/my-videos-list"
import { Button } from "@/components/ui/button"
import { PlusCircle } from "lucide-react"
import Link from "next/link"

export default function MyVideosPage() {
  return (
    <div className="min-h-screen pb-20">
      <AppHeader />

      <main className="px-4 py-6 space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Mes vidéos</h1>
          <Link href="/upload">
            <Button>
              <PlusCircle className="w-4 h-4 mr-2" />
              Nouvelle
            </Button>
          </Link>
        </div>

        <MyVideosList />
      </main>

      <MobileNav />
    </div>
  )
}

import Link from "next/link"
import { Radio } from "lucide-react"
import { AppHeader } from "@/components/app-header"
import { MobileNav } from "@/components/mobile-nav"
import { Button } from "@/components/ui/button"

export default function LivePage() {
  return (
    <div className="min-h-screen pb-20">
      <AppHeader />

      <main className="px-4 py-12 max-w-md mx-auto text-center space-y-4">
        <div className="mx-auto w-16 h-16 rounded-full bg-muted flex items-center justify-center">
          <Radio className="w-8 h-8 text-muted-foreground" />
        </div>
        <h1 className="text-2xl font-bold">Direct — bientôt disponible</h1>
        <p className="text-muted-foreground text-sm">
          Les lives en direct arriveront dans une prochaine version. En attendant, téléversez vos vidéos : elles sont
          diffusées en streaming à tous les spectateurs.
        </p>
        <div className="flex gap-2 justify-center pt-2">
          <Link href="/upload">
            <Button>Téléverser une vidéo</Button>
          </Link>
          <Link href="/videos">
            <Button variant="outline">Voir les vidéos</Button>
          </Link>
        </div>
      </main>

      <MobileNav />
    </div>
  )
}

import { AppHeader } from "@/components/app-header"
import { MobileNav } from "@/components/mobile-nav"
import { UploadForm } from "@/components/upload-form"

export default function UploadPage() {
  return (
    <div className="min-h-screen pb-20">
      <AppHeader />

      <main className="px-4 py-6">
        <div className="max-w-2xl mx-auto space-y-6">
          <div className="space-y-2">
            <h1 className="text-2xl font-bold">Téléverser une vidéo</h1>
            <p className="text-muted-foreground">Partagez votre message dans un cadre de pureté et de sainteté</p>
          </div>

          <UploadForm />
        </div>
      </main>

      <MobileNav />
    </div>
  )
}

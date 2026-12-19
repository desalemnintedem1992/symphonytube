import { AppHeader } from "@/components/app-header"
import { MobileNav } from "@/components/mobile-nav"
import { SettingsList } from "@/components/settings/settings-list"
import { ArrowLeft } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"

export default function SettingsPage() {
  return (
    <div className="min-h-screen pb-20">
      <AppHeader />

      <main className="px-4 py-6 space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/profile">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="w-5 h-5" />
            </Button>
          </Link>
          <h1 className="text-2xl font-bold">Paramètres</h1>
        </div>

        <SettingsList />
      </main>

      <MobileNav />
    </div>
  )
}

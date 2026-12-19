import { AppHeader } from "@/components/app-header"
import { MobileNav } from "@/components/mobile-nav"
import { NotificationSettings } from "@/components/settings/notification-settings"
import { ArrowLeft } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"

export default function NotificationsPage() {
  return (
    <div className="min-h-screen pb-20">
      <AppHeader />

      <main className="px-4 py-6 space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/settings">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="w-5 h-5" />
            </Button>
          </Link>
          <h1 className="text-2xl font-bold">Notifications</h1>
        </div>

        <NotificationSettings />
      </main>

      <MobileNav />
    </div>
  )
}

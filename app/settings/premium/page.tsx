"use client"

import { AppHeader } from "@/components/app-header"
import { MobileNav } from "@/components/mobile-nav"
import { PremiumSettings } from "@/components/settings/premium-settings"
import { ArrowLeft } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"

export default function PremiumSettingsPage() {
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
          <div>
            <h1 className="text-2xl font-bold">Abonnement premium</h1>
            <p className="text-sm text-muted-foreground">Essai gratuit et abonnement payant en Pi</p>
          </div>
        </div>

        <PremiumSettings />
      </main>

      <MobileNav />
    </div>
  )
}

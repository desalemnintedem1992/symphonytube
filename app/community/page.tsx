"use client"

import { useState } from "react"
import Link from "next/link"
import { Search } from "lucide-react"
import { AppHeader } from "@/components/app-header"
import { MobileNav } from "@/components/mobile-nav"
import { PostFeed } from "@/components/post-feed"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export default function CommunityPage() {
  const [tab, setTab] = useState("feed")

  return (
    <div className="min-h-screen pb-20">
      <AppHeader />

      <main className="px-4 py-6 space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Communauté</h1>
          <Link href="/people">
            <Button variant="outline" size="sm" className="bg-transparent">
              <Search className="w-4 h-4 mr-1" />
              Personnes
            </Button>
          </Link>
        </div>

        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="w-full">
            <TabsTrigger value="feed" className="flex-1">
              Fil
            </TabsTrigger>
            <TabsTrigger value="following" className="flex-1">
              Abonnements
            </TabsTrigger>
            <TabsTrigger value="prayer" className="flex-1">
              🙏 Prière
            </TabsTrigger>
          </TabsList>

          <TabsContent value="feed" className="pt-4">
            <PostFeed kind="post" emptyMessage="Aucune publication pour le moment. Soyez le premier à partager !" />
          </TabsContent>
          <TabsContent value="following" className="pt-4">
            <PostFeed kind="post" following composer={false} emptyMessage="Abonnez-vous à des personnes pour voir leurs publications ici." />
          </TabsContent>
          <TabsContent value="prayer" className="pt-4">
            <PostFeed kind="prayer" emptyMessage="Aucune demande de prière. Partagez la vôtre : la communauté priera avec vous." />
          </TabsContent>
        </Tabs>
      </main>

      <MobileNav />
    </div>
  )
}

"use client"

import { AppHeader } from "@/components/app-header"
import { MobileNav } from "@/components/mobile-nav"
import { VideoList } from "@/components/video-list"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export default function VideosPage() {
  return (
    <div className="min-h-screen pb-20">
      <AppHeader />

      <main className="px-4 py-6">
        <Tabs defaultValue="recent" className="space-y-6">
          <TabsList className="w-full">
            <TabsTrigger value="recent" className="flex-1">
              Récentes
            </TabsTrigger>
            <TabsTrigger value="popular" className="flex-1">
              Populaires
            </TabsTrigger>
          </TabsList>

          <TabsContent value="recent">
            <VideoList query={{ sort: "recent", limit: 50 }} showUploadCta />
          </TabsContent>
          <TabsContent value="popular">
            <VideoList query={{ sort: "views", limit: 50 }} showUploadCta />
          </TabsContent>
        </Tabs>
      </main>

      <MobileNav />
    </div>
  )
}

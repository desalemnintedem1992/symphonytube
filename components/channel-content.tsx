"use client"

import { PostFeed } from "@/components/post-feed"
import { VideoList } from "@/components/video-list"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export function ChannelContent({ channelId }: { channelId: string }) {
  return (
    <div className="px-4 py-6">
      <Tabs defaultValue="videos" className="space-y-4">
        <TabsList className="w-full">
          <TabsTrigger value="videos" className="flex-1">
            Vidéos
          </TabsTrigger>
          <TabsTrigger value="posts" className="flex-1">
            Publications
          </TabsTrigger>
        </TabsList>
        <TabsContent value="videos">
          <VideoList query={{ owner: channelId, sort: "recent", limit: 50 }} emptyMessage="Cette chaîne n'a pas encore publié de vidéo." />
        </TabsContent>
        <TabsContent value="posts">
          <PostFeed kind="post" author={channelId} composer={false} emptyMessage="Aucune publication." />
        </TabsContent>
      </Tabs>
    </div>
  )
}

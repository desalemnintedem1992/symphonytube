import { AppHeader } from "@/components/app-header"
import { MobileNav } from "@/components/mobile-nav"
import { ChannelHeader } from "@/components/channel-header"
import { ChannelContent } from "@/components/channel-content"

export default async function ChannelPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  return (
    <div className="min-h-screen pb-20">
      <AppHeader />

      <main>
        <ChannelHeader channelId={id} />
        <ChannelContent channelId={id} />
      </main>

      <MobileNav />
    </div>
  )
}

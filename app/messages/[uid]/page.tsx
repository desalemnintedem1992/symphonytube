import { AppHeader } from "@/components/app-header"
import { ChatView } from "@/components/chat-view"

export default async function ConversationPage({ params }: { params: Promise<{ uid: string }> }) {
  const { uid } = await params

  return (
    <div className="min-h-screen">
      <AppHeader />
      <ChatView peerUid={uid} />
    </div>
  )
}

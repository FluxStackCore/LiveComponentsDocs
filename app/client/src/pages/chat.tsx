import { LivePage } from '../framework/LivePage'
import type { Metadata } from '../framework/routes'
import { ChatDemo } from '../live/ChatDemo'

export const metadata: Metadata = {
  title: 'Chat · FluxStack Live',
  description: 'Mensagens em tempo real numa sala.',
}

export default function ChatPage() {
  return (
    <LivePage title="Chat" description="Mensagens em tempo real numa sala.">
      <ChatDemo />
    </LivePage>
  )
}

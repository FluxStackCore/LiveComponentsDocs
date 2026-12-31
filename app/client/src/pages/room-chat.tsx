import { LivePage } from '../framework/LivePage'
import type { Metadata } from '../framework/routes'
import { RoomChatDemo } from '../live/RoomChatDemo'

export const metadata: Metadata = {
  title: 'Room Chat · FluxStack Live',
  description: 'Chat com várias salas e lista de salas.',
}

export default function RoomChatPage() {
  return (
    <LivePage title="Room Chat" description="Chat com várias salas e lista de salas.">
      <RoomChatDemo />
    </LivePage>
  )
}

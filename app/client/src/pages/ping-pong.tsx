import { LivePage } from '../framework/LivePage'
import type { Metadata } from '../framework/routes'
import { PingPongDemo } from '../live/PingPongDemo'

export const metadata: Metadata = {
  title: 'Ping Pong · FluxStack Live',
  description: 'Tempo de ida e volta das mensagens binárias.',
}

export default function PingPongPage() {
  return (
    <LivePage title="Ping Pong" description="Tempo de ida e volta das mensagens binárias.">
      <PingPongDemo />
    </LivePage>
  )
}

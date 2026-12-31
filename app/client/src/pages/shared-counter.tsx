import { LivePage } from '../framework/LivePage'
import type { Metadata } from '../framework/routes'
import { SharedCounterDemo } from '../live/SharedCounterDemo'

export const metadata: Metadata = {
  title: 'Shared Counter · FluxStack Live',
  description: 'Uma sala global sincroniza o contador entre abas.',
}

export default function SharedCounterPage() {
  return (
    <LivePage title="Shared Counter" description="Uma sala global sincroniza o contador entre abas.">
      <SharedCounterDemo />
    </LivePage>
  )
}

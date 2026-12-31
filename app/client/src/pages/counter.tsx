import { LivePage } from '../framework/LivePage'
import type { Metadata } from '../framework/routes'
import { CounterDemo } from '../live/CounterDemo'

export const metadata: Metadata = {
  title: 'Counters · FluxStack Live',
  description: 'Estado local, isolado por sala e compartilhado em tempo real.',
}

export default function CounterPage() {
  return (
    <LivePage title="Counters" description="Estado local, isolado por sala e compartilhado em tempo real.">
      <CounterDemo />
    </LivePage>
  )
}

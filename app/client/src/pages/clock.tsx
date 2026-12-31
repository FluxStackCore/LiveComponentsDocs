import { LivePage } from '../framework/LivePage'
import type { Metadata } from '../framework/routes'
import { ClockDemo } from '../live/ClockDemo'

export const metadata: Metadata = {
  title: 'Clock · FluxStack Live',
  description: 'Relógio que anda no servidor.',
}

export default function ClockPage() {
  return (
    <LivePage title="Clock" description="Relógio que anda no servidor.">
      <ClockDemo />
    </LivePage>
  )
}

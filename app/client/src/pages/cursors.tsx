import { LivePage } from '../framework/LivePage'
import type { Metadata } from '../framework/routes'
import { CursorsDemo } from '../live/CursorsDemo'

export const metadata: Metadata = {
  title: 'Cursors · FluxStack Live',
  description: 'Cursores de quem está na página, ao vivo.',
}

export default function CursorsPage() {
  return (
    <LivePage title="Cursors" description="Cursores de quem está na página, ao vivo.">
      <CursorsDemo />
    </LivePage>
  )
}

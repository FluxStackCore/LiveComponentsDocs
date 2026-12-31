import { LiveShell } from '../framework/LiveShell'
import type { Metadata } from '../framework/routes'
import { HomePage } from './HomePage'

export const metadata: Metadata = {
  title: 'Demos · FluxStack Live',
  description: 'Todas as demonstrações de Live Components.',
}

export default function Home() {
  return (
    <LiveShell params={{}} ssr preload={[HomePage]}>
      <HomePage />
    </LiveShell>
  )
}

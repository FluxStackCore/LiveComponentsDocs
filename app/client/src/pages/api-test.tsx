import { LiveShell } from '../framework/LiveShell'
import type { Metadata } from '../framework/routes'
import { ApiTest } from '../live/ApiTest'

export const metadata: Metadata = {
  title: 'API · FluxStack Live',
  description: 'Chamadas tipadas à API com o Eden Treaty.',
}

export default function ApiTestPage() {
  return (
    <LiveShell params={{}} ssr preload={[ApiTest]}>
      <ApiTest />
    </LiveShell>
  )
}

import { LiveShell } from '../framework/LiveShell'
import type { Metadata } from '../framework/routes'
import { LiveDocsPage } from './LiveDocsPage'

export const metadata: Metadata = {
  title: 'Live Components · FluxStack',
  description:
    'Componentes com estado no servidor, sincronizados em tempo real com o navegador. Documentação com demonstrações ao vivo.',
}

export default function Docs() {
  return (
    <LiveShell params={{}} ssr preload={[LiveDocsPage]}>
      <LiveDocsPage />
    </LiveShell>
  )
}

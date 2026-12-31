import { LivePage } from '../framework/LivePage'
import type { Metadata } from '../framework/routes'
import { AuthDemo } from '../live/AuthDemo'

export const metadata: Metadata = {
  title: 'Auth · FluxStack Live',
  description: 'Papéis e permissões declarados na classe.',
}

export default function AuthPage() {
  return (
    <LivePage title="Auth" description="Papéis e permissões declarados na classe.">
      <AuthDemo />
    </LivePage>
  )
}

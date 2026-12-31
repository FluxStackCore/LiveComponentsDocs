import { LivePage } from '../framework/LivePage'
import type { Metadata } from '../framework/routes'
import { FormDemo } from '../live/FormDemo'

export const metadata: Metadata = {
  title: 'Live Form · FluxStack Live',
  description: 'Formulário com campos sincronizados pelo servidor.',
}

export default function FormPage() {
  return (
    <LivePage title="Live Form" description="Formulário com campos sincronizados pelo servidor.">
      <FormDemo />
    </LivePage>
  )
}

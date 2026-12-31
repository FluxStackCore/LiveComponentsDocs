import { LivePage } from '../framework/LivePage'
import type { Metadata } from '../framework/routes'
import { UploadDemo } from '../live/UploadDemo'

export const metadata: Metadata = {
  title: 'Upload · FluxStack Live',
  description: 'Envio de arquivo em pedaços, com progresso vindo do servidor.',
}

export default function UploadPage() {
  return (
    <LivePage title="Upload" description="Envio de arquivo em pedaços, com progresso vindo do servidor.">
      <UploadDemo />
    </LivePage>
  )
}

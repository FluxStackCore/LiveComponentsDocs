// Só a roda, para abrir numa janela ao lado.
import { LivePage } from '../framework/LivePage'
import type { Metadata } from '../framework/routes'
import { Roda } from '../live/Roda'
import { getT } from '../messages'

export const metadata = (): Metadata => ({ title: `${getT('roda')('tituloJanela')} · FluxStack`, robots: 'noindex' })
export const nav = false

export default function JanelaDaRoda() {
  return (
    <div className="janela-roda">
      <h1>{getT('roda')('tituloJanela')}</h1>
      <LivePage>
        <Roda textos={getT('roda').texts} />
      </LivePage>
    </div>
  )
}

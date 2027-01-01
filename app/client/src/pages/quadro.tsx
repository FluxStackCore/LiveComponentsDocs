// Só uma tela do quadro, para abrir no celular ou numa janela ao lado.
import { LivePage } from '../framework/LivePage'
import type { Metadata } from '../framework/routes'
import { TelaCheia } from '../live/TelaCheia'
import { getT } from '../messages'

export const metadata = (): Metadata => ({ title: `${getT('quadro')('tituloJanela')} · FluxStack`, robots: 'noindex' })
export const nav = false

export default function JanelaDoQuadro() {
  const t = getT('quadro')
  return (
    <div className="quadro-cheio">
      <h1>{t('tituloJanela')}</h1>
      <p>{t('dicaJanela')}</p>
      <LivePage>
        <TelaCheia textos={t.texts} />
      </LivePage>
    </div>
  )
}

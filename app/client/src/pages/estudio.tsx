// O estúdio: uma música feita por várias pessoas ao mesmo tempo.
import { Codigo } from '../docs/Codigo'
import { Estudio } from '../estudio/Estudio'
import '../estudio/estudio.css'
import { LivePage } from '../framework/LivePage'
import type { Metadata } from '../framework/routes'
import { getT } from '../messages'
// O código mostrado é o arquivo que está rodando.
import noServidor from '../../../server/live/LiveEstudio.ts?raw'

export const metadata = (): Metadata => ({
  title: `${getT('estudio')('titulo')} · FluxStack`,
  description: getT('estudio')('descricao'),
  openGraph: { image: '/capa.png', siteName: 'FluxStack' },
})

export default function PaginaDoEstudio() {
  const t = getT('estudio')
  return (
    <div className="pagina-estudio">
      <LivePage>
        <Estudio textos={t.texts} />
      </LivePage>
      <section className="est-sobre">
        <h2>{t('comoTitulo')}</h2>
        <div className="lado-a-lado">
          <div>
            <p>{t('comoTempo')}</p>
            <p>{t('comoNotas')}</p>
            <p>{t('comoSom')}</p>
            <p>{t('comoGuarda')}</p>
          </div>
          <Codigo info="ts app/server/live/LiveEstudio.ts" codigo={noServidor.trim()} />
        </div>
      </section>
    </div>
  )
}

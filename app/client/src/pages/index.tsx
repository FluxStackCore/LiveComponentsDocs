import { FLUXSTACK_VERSION } from '@core/utils/version'
import { Codigo } from '../docs/Codigo'
import { EnderecoAntigo } from '../docs/EnderecoAntigo'
import { LivePage } from '../framework/LivePage'
import type { Metadata } from '../framework/routes'
import { RscLink } from '../framework/RscLink'
import { Quadro } from '../live/Quadro'
import { getT, href } from '../messages'
// O código mostrado é o arquivo que está rodando, e não uma cópia.
import noServidor from '../../../server/live/LiveQuadro.ts?raw'
import naSala from '../../../server/live/rooms/QuadroRoom.ts?raw'
import naTela from '../live/Tela.tsx?raw'

export const metadata = (): Metadata => ({
  title: getT('inicio')('tituloPagina'),
  description: getT('inicio')('descricao'),
  openGraph: { image: '/capa.png', siteName: 'FluxStack' },
})

const VEM = [
  { titulo: 'paginas', texto: 'paginasTexto', guia: 'guias/paginas' },
  { titulo: 'formularios', texto: 'formulariosTexto', guia: 'guias/formularios' },
  { titulo: 'api', texto: 'apiTexto', guia: 'guias/api' },
  { titulo: 'contas', texto: 'contasTexto', guia: 'guias/login' },
  { titulo: 'fundo', texto: 'fundoTexto', guia: 'guias/segundo-plano' },
  { titulo: 'producao', texto: 'producaoTexto', guia: 'guias/publicar' },
] as const

export default function Inicio() {
  const t = getT('inicio')
  return (
    <div className="inicio">
      <EnderecoAntigo />
      <section className="abertura">
        <h1>{t('titulo')}</h1>
        <div>
          <p>{t('texto')}</p>
          <Codigo info="bash" codigo="bunx create-fluxstack meu-app --db sqlite" />
          <p className="acoes">
            <RscLink href={href('/docs/comece-aqui')} className="botao">
              {t('comecar')}
            </RscLink>
            <RscLink href={href('/docs/tutorial/1-projeto')} className="botao-leve">
              {t('tutorial')}
            </RscLink>
          </p>
          <p className="versao">
            <RscLink href={href('/docs/novidades')}>{t('versao', { versao: FLUXSTACK_VERSION })}</RscLink>
          </p>
        </div>
      </section>

      <section className="palco">
        <div className="palco-texto">
          <h2>{t('quadroTitulo')}</h2>
          <p>{t('quadroTexto')}</p>
        </div>
        <LivePage>
          <Quadro textos={getT('quadro').texts} endereco={href('/quadro')} />
        </LivePage>
      </section>

      <section className="palco">
        <div className="palco-texto">
          <h2>{t('estudioTitulo')}</h2>
          <p>{t('estudioTexto')}</p>
        </div>
        <p className="acoes">
          <RscLink href={href('/estudio')} className="botao">
            {t('estudioAbrir')}
          </RscLink>
        </p>
      </section>

      <section>
        <h2>{t('comoTitulo')}</h2>
        <p className="largura-texto">{t('comoTexto')}</p>
        <div className="lado-a-lado">
          <div>
            <h3>{t('noServidor')}</h3>
            <p>{t('noServidorTexto')}</p>
            <Codigo info="ts app/server/live/rooms/QuadroRoom.ts" codigo={naSala.trim()} />
            <Codigo info="ts app/server/live/LiveQuadro.ts" codigo={noServidor.trim()} />
          </div>
          <div>
            <h3>{t('naTela')}</h3>
            <p>{t('naTelaTexto')}</p>
            <Codigo info="tsx app/client/src/live/Tela.tsx" codigo={naTela.trim()} />
          </div>
        </div>
      </section>

      <section>
        <h2>{t('vemTitulo')}</h2>
        <ul className="vem">
          {VEM.map(({ titulo, texto, guia }) => (
            <li key={titulo}>
              <h3>
                <RscLink href={href(`/docs/${guia}`)}>{t(titulo)}</RscLink>
              </h3>
              <p>{t(texto)}</p>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2>{t('escolhaTitulo')}</h2>
        <dl className="escolha">
          <div>
            <dt>{t('sim')}</dt>
            <dd>{t('simTexto')}</dd>
          </div>
          <div>
            <dt>{t('nao')}</dt>
            <dd>{t('naoTexto')}</dd>
          </div>
        </dl>
        <p className="acoes">
          <RscLink href={href('/docs/limites')}>{t('limites')}</RscLink>
          <RscLink href={href('/docs/vindo-do-next')}>{t('next')}</RscLink>
        </p>
      </section>
    </div>
  )
}

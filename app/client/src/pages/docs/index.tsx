import { grupos } from '../../docs/acervo'
import type { Metadata } from '../../framework/routes'
import { RscLink } from '../../framework/RscLink'
import { getLang, getT, href } from '../../messages'

export const metadata = (): Metadata => ({
  title: `${getT('docs')('tituloIndice')} · FluxStack`,
  description: getT('docs')('descricaoIndice'),
  openGraph: { image: '/capa.png', siteName: 'FluxStack' },
})

const SOBRE = {
  inicio: 'sobreInicio',
  tutorial: 'sobreTutorial',
  guias: 'sobreGuias',
  referencia: 'sobreReferencia',
} as const

export default function Indice() {
  const t = getT('docs')
  const nomes = getT('grupos')
  return (
    <article className="texto indice">
      <h1>{t('tituloIndice')}</h1>
      <p className="descricao">{t('introIndice')}</p>
      {grupos(getLang()).map(({ grupo, paginas }) => (
        <section key={grupo}>
          <h2>{nomes(grupo)}</h2>
          <p>{t(SOBRE[grupo])}</p>
          <ul>
            {paginas.map(({ slug, titulo, traduzida }) => (
              <li key={slug} lang={traduzida ? undefined : 'pt-BR'}>
                <RscLink href={href(`/docs/${slug}`)}>{titulo}</RscLink>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </article>
  )
}

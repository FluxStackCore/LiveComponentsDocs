import { abrir, escritasEm, vizinhas } from '../../docs/acervo'
import { lerSecoes } from '../../docs/leitura'
import { Markdown } from '../../docs/Markdown'
import { NestaPagina } from '../../docs/NestaPagina'
import { notFound } from '../../framework/control-flow'
import type { Metadata, PageProps, RouteParams } from '../../framework/routes'
import { RscLink } from '../../framework/RscLink'
import { getLang, getT, href } from '../../messages'

type Params = RouteParams<'docs/[...rest]'>
const buscarPagina = ({ rest }: Params) => abrir(getLang(), rest.join('/'))

export const metadata = (params: Params): Metadata => {
  const pagina = buscarPagina(params)
  if (!pagina) return {}
  return {
    title: `${pagina.titulo} · FluxStack`,
    description: pagina.descricao,
    openGraph: { type: 'article', image: '/capa.png', siteName: 'FluxStack' },
    // O texto é o mesmo da página em português: não deve disputar com ela nos buscadores.
    ...(!pagina.traduzida && { robots: 'noindex' }),
  }
}

export const staticParams = () => escritasEm(getLang()).map(({ slug }) => ({ rest: slug.split('/') }))

export default function PaginaDeDocs({ params }: PageProps<'docs/[...rest]'>) {
  const pagina = buscarPagina(params)
  if (!pagina) notFound()
  const t = getT('docs')
  const { anterior, proxima } = vizinhas(getLang(), pagina.slug)
  return (
    <>
      <article className="texto">
        <p className="grupo">{getT('grupos')(pagina.grupo)}</p>
        {!pagina.traduzida && <p className="sem-traducao">{t('semTraducao')}</p>}
        <div lang={pagina.traduzida ? undefined : 'pt-BR'}>
          <h1>{pagina.titulo}</h1>
          <p className="descricao">{pagina.descricao}</p>
          <Markdown texto={pagina.corpo} />
        </div>
        <nav className="vizinhas" aria-label={`${t('anterior')} / ${t('proxima')}`}>
          {anterior && (
            <RscLink href={href(`/docs/${anterior.slug}`)}>
              <small>{t('anterior')}</small> {anterior.titulo}
            </RscLink>
          )}
          {proxima && (
            <RscLink href={href(`/docs/${proxima.slug}`)} className="proxima">
              <small>{t('proxima')}</small> {proxima.titulo}
            </RscLink>
          )}
        </nav>
      </article>
      <NestaPagina titulo={t('nestaPagina')} secoes={lerSecoes(pagina.corpo)} />
    </>
  )
}

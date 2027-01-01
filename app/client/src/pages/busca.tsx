// A busca sem JavaScript, e um endereço para mandar a alguém: /busca?q=cache
import { pageRequest } from '@server/page'
import { escritasEm } from '../docs/acervo'
import { buscar, criarIndice } from '../docs/procurar'
import type { Metadata } from '../framework/routes'
import { RscLink } from '../framework/RscLink'
import { getLang, getT, href } from '../messages'

export const metadata = (): Metadata => ({ title: `${getT('busca')('titulo')} · FluxStack`, robots: 'noindex' })
export const nav = false
export const cache = false

export default function PaginaDeBusca() {
  const t = getT('busca')
  const texto = (pageRequest().searchParams.get('q') ?? '').slice(0, 100)
  const achados = buscar(criarIndice(escritasEm(getLang()), escritasEm('pt-BR')), texto, 30)
  return (
    <div className="texto pagina-busca">
      <h1>{t('titulo')}</h1>
      <form action={href('/busca')} role="search">
        <input type="search" name="q" defaultValue={texto} aria-label={t('campo')} placeholder={t('exemplo')} />
        <button className="botao">{t('botao')}</button>
      </form>
      {texto && <p>{achados.length > 0 ? t('achados', { count: achados.length }) : t('nada', { texto })}</p>}
      <ol>
        {achados.map(({ slug, id, pagina, secao, resumo, emPortugues }) => (
          <li key={`${slug}#${id}`}>
            <RscLink href={href(`/docs/${slug}${id ? `#${id}` : ''}`)} lang={emPortugues ? 'pt-BR' : undefined}>
              {secao ? `${pagina}: ${secao}` : pagina}
            </RscLink>
            {emPortugues && <em> {t('emPortugues')}</em>}
            <p lang={emPortugues ? 'pt-BR' : undefined}>{resumo}</p>
          </li>
        ))}
      </ol>
    </div>
  )
}

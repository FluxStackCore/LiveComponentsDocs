import { grupos } from '../../docs/acervo'
import { MenuMovel } from '../../docs/MenuMovel'
import { RscLink } from '../../framework/RscLink'
import type { LayoutProps } from '../../framework/routes'
import { getLang, getT, href } from '../../messages'

function Menu({ atual }: { atual: string }) {
  const nomes = getT('grupos')
  return grupos(getLang()).map(({ grupo, paginas }) => (
    <section key={grupo}>
      <h2>{nomes(grupo)}</h2>
      <ul>
        {paginas.map(({ slug, titulo, traduzida }) => (
          <li key={slug}>
            <RscLink href={href(`/docs/${slug}`)} aria-current={slug === atual ? 'page' : undefined}>
              <span lang={traduzida ? undefined : 'pt-BR'}>{titulo}</span>
            </RscLink>
          </li>
        ))}
      </ul>
    </section>
  ))
}

export default function DocsLayout({ children, params }: LayoutProps) {
  const t = getT('docs')
  const atual = Array.isArray(params.rest) ? params.rest.join('/') : ''
  return (
    <div className="docs">
      <MenuMovel nome={t('paginas')}>
        <nav className="menu" aria-label={t('paginas')}>
          <Menu atual={atual} />
        </nav>
      </MenuMovel>
      <nav className="menu menu-fixo" aria-label={t('paginas')}>
        <Menu atual={atual} />
      </nav>
      {children}
    </div>
  )
}

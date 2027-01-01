// O cabeçalho do site, montado por pages/_layout.tsx. Só as portas de entrada: a lista das páginas fica no menu de /docs.
import { currentPage, localPath } from '@core/utils/page-language'
import { Busca } from '../docs/Busca'
import { Tema } from '../docs/Tema'
import { RscLink } from '../framework/RscLink'
import { getT, i18n } from '../messages'
import { Marca } from './Marca'

const LINKS = [
  { chave: 'comecar', href: '/docs/comece-aqui', dentro: /^\/docs\/(comece|como|novidades|vindo|limites)/ },
  { chave: 'tutorial', href: '/docs/tutorial/1-projeto', dentro: /^\/docs\/tutorial/ },
  { chave: 'guias', href: '/docs/guias/paginas', dentro: /^\/docs\/guias/ },
  { chave: 'referencia', href: '/docs/referencia/paginas', dentro: /^\/docs\/referencia/ },
  { chave: 'estudio', href: '/estudio', dentro: /^\/estudio/ },
] as const

export function SiteHeader() {
  const t = getT('site')
  const { pathname, lang } = currentPage()
  return (
    <header className="topo">
      <a href="#conteudo" className="pular">
        {t('pular')}
      </a>
      <RscLink href={localPath('/', lang)} className="marca">
        <Marca />
        FluxStack
      </RscLink>
      <nav aria-label={t('principal')}>
        {LINKS.map(({ chave, href, dentro }) => (
          <RscLink key={chave} href={localPath(href, lang)} aria-current={dentro.test(pathname) ? 'true' : undefined}>
            {t(chave)}
          </RscLink>
        ))}
      </nav>
      <Busca textos={getT('busca').texts} base={localPath('/', lang)} />
      <Tema claro={t('claro')} escuro={t('escuro')} />
      <span className="idiomas">
        <i18n.LanguageSwitch />
      </span>
      <a href="https://github.com/FluxStackCore/FluxStack" className="github">
        GitHub
      </a>
    </header>
  )
}

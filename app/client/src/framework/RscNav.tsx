// O cabeçalho do site. O do modelo lista todas as páginas; aqui são só as portas de entrada.
import { localPath } from '@core/utils/page-language'
import { Busca } from '../docs/Busca'
import { Tema } from '../docs/Tema'
import { getT, i18n } from '../messages'
import { Marca } from './Marca'
import { RscLink } from './RscLink'

const LINKS = [
  { chave: 'comecar', href: '/docs/comece-aqui', dentro: /^\/docs\/(comece|como|vindo|limites)/ },
  { chave: 'tutorial', href: '/docs/tutorial/1-projeto', dentro: /^\/docs\/tutorial/ },
  { chave: 'guias', href: '/docs/guias/paginas', dentro: /^\/docs\/guias/ },
  { chave: 'referencia', href: '/docs/referencia/paginas', dentro: /^\/docs\/referencia/ },
] as const

export function RscNav({ active, lang }: { active: string; lang?: string | undefined }) {
  const t = getT('site')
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
          <RscLink key={chave} href={localPath(href, lang)} aria-current={dentro.test(active) ? 'true' : undefined}>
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

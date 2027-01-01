import { SiteHeader } from '../components/SiteHeader'
import { TEMA_ANTES_DE_PINTAR } from '../docs/tema-inicial'
import type { LayoutProps, PageDocument } from '../framework/routes'
import { getT } from '../messages'

/** O tema escolhido entra em <html data-tema> antes da hidratação (docs/tema-inicial.ts). */
export const document: PageDocument = { html: { suppressHydrationWarning: true } }

export default function Layout({ children }: LayoutProps) {
  const t = getT('site')
  return (
    <>
      {/* biome-ignore lint/security/noDangerouslySetInnerHtml: texto fixo, para não piscar o tema errado */}
      <script dangerouslySetInnerHTML={{ __html: TEMA_ANTES_DE_PINTAR }} />
      <SiteHeader />
      <main id="conteudo" tabIndex={-1}>
        {children}
      </main>
      <footer className="rodape">
        <p>{t('rodape')}</p>
        <nav aria-label="GitHub">
          <a href="https://github.com/FluxStackCore/FluxStack">FluxStack</a>
          <a href="https://github.com/FluxStackCore/fluxstack-live">Live Components</a>
          <a href="https://www.npmjs.com/package/create-fluxstack">npm</a>
        </nav>
      </footer>
    </>
  )
}

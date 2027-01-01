// LivePage — wrapper de página que usa Live Components.
//
// Esconde a cerimônia: cabeçalho + conexão Live + params. O dev só escreve
// <LivePage><MeuDemoLive/></LivePage>: o HTML já sai com o estado inicial
// (defaultState + initialState) e, no navegador, o componente conecta e assume o
// estado do servidor. A conexão é única e continua entre as páginas (./LiveConnection.tsx).
//
// Se o demo quebrar no servidor, só ele vira placeholder; o navegador tenta de
// novo. Para um componente que não suporta SSR, use <LivePage ssr={false}>.
import { Children, isValidElement, type ComponentType, type ReactNode } from 'react'
import { LiveShell } from './LiveShell'
import type { RouteParams } from './routes'

const CLIENT_REFERENCE = Symbol.for('react.client.reference')

/**
 * Componentes client escritos dentro da página. Passados como prop, o React só
 * renderiza a LiveShell com o código deles carregado; sem isso, a 1ª visita após
 * ligar o servidor poderia mandar o placeholder antes do conteúdo.
 */
function clientComponents(node: ReactNode, found = new Set<ComponentType>()): ComponentType[] {
  Children.forEach(node, (child) => {
    if (!isValidElement<{ children?: ReactNode }>(child)) return
    const { type } = child
    if (typeof type === 'function' && '$$typeof' in type && type.$$typeof === CLIENT_REFERENCE) {
      found.add(type as ComponentType)
    }
    clientComponents(child.props.children, found)
  })
  return [...found]
}

export function LivePage({
  params,
  ssr = true,
  children,
}: {
  /** Só para trocar o que useParams() devolve aqui dentro; os da rota ele já conhece. */
  params?: RouteParams
  /** `false`: os children só renderizam no navegador (o HTML traz um placeholder). */
  ssr?: boolean
  children: ReactNode
}) {
  // O do modelo traz título, fundo e margens próprios. Aqui quem cuida disso é a página.
  return (
    <LiveShell {...(params && { params })} ssr={ssr} preload={ssr ? clientComponents(children) : []}>
      {children}
    </LiveShell>
  )
}

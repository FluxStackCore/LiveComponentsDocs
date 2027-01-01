// LivePage — wrapper de página que usa Live Components.
//
// Este arquivo e o LiveShell.tsx são seus: mude a aparência à vontade. Os outros desta pasta só apontam para o
// framework.
//
// Esconde a cerimônia: conexão Live. O dev só escreve
// <LivePage><MeuDemoLive/></LivePage>: o HTML já sai com o estado inicial
// (defaultState + initialState) e, no navegador, o componente conecta e assume o
// estado do servidor. A conexão é única e continua entre as páginas (./LiveConnection.tsx).
//
// Se o demo quebrar no servidor, só ele vira placeholder; o navegador tenta de
// novo. Para um componente que não suporta SSR, use <LivePage ssr={false}>.
import type { ReactNode } from 'react'
import { clientComponents } from '@core/client/framework/client-components'
import { LiveShell } from './LiveShell'
import type { RouteParams } from './routes'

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

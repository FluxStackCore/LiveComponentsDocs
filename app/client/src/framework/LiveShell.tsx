'use client'
// Parte client do LivePage: o que aparece enquanto conecta e a tela de um componente que quebrou. Estes dois são seus.
// A conexão vem do framework. Use <LivePage>, não este componente direto.
import { LiveArea, type LiveShellProps } from '@core/client/framework/LiveArea'
import { LiveErrorBoundary } from '../components/LiveErrorBoundary'

function Loading() {
  return (
    <p className="carregando" role="status">
      …
    </p>
  )
}

export function LiveShell({ params, ssr, children }: LiveShellProps) {
  return (
    <LiveArea params={params} ssr={ssr} loading={<Loading />} Boundary={LiveErrorBoundary}>
      {children}
    </LiveArea>
  )
}

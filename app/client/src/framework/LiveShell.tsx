'use client'
// Parte client do LivePage: Provider da conexão Live, params e o isolamento de
// um demo que quebra. Use <LivePage>, não este componente direto.
import { Suspense, type ComponentType, type ReactNode } from 'react'
import { LiveErrorBoundary } from '../components/LiveErrorBoundary'
import { ClientOnly } from './ClientOnly'
import { LiveConnection } from './LiveConnection'
import { KeepTyped } from './KeepTyped'
import { ParamsProvider } from './params'
import type { RouteParams } from './routes'

function Loading() {
  return (
    <p className="carregando" role="status">
      …
    </p>
  )
}

export interface LiveShellProps {
  params?: RouteParams
  ssr: boolean
  /** Componentes client dos children. Não é lido: recebê-los faz o React esperar o código deles (ver LivePage). */
  preload: ComponentType[]
  children: ReactNode
}

export function LiveShell({ params, ssr, children }: LiveShellProps) {
  const live = (
    <LiveConnection>
      <LiveErrorBoundary>
        {/* Erro no servidor: o React manda o fallback deste trecho e o navegador tenta de novo. */}
        <Suspense fallback={<Loading />}>
          {ssr ? <KeepTyped>{children}</KeepTyped> : <ClientOnly fallback={<Loading />}>{children}</ClientOnly>}
        </Suspense>
      </LiveErrorBoundary>
    </LiveConnection>
  )
  return params ? <ParamsProvider params={params}>{live}</ParamsProvider> : live
}

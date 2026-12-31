'use client'
import type { ReactNode } from 'react'
import { errorDigest } from '../framework/control-flow'
import { ErrorBoundary } from './ErrorBoundary'

function LiveErrorFallback({ onReset }: { error: Error; onReset: () => void }) {
  return (
    <p className="carregando" role="alert">
      <button type="button" className="botao-leve" onClick={onReset}>
        Tentar de novo / Try again
      </button>
    </p>
  )
}

export function LiveErrorBoundary({ children }: { children: ReactNode }) {
  return (
    <ErrorBoundary
      fallback={(error, reset) => {
        // Veio de um server component (erro, notFound(), redirect()): é com as telas da rota.
        if (errorDigest(error)) throw error
        return <LiveErrorFallback error={error} onReset={reset} />
      }}
    >
      {children}
    </ErrorBoundary>
  )
}

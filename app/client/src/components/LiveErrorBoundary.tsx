'use client'
import { useEffect, useState, type ReactNode } from 'react'
import { errorDigest } from '../framework/control-flow'
import { siteUpdated } from '../framework/new-version'
import { ErrorBoundary } from './ErrorBoundary'

function LiveErrorFallback({ onReset }: { onReset: () => void }) {
  // Depois de um deploy, o código antigo desta aba pode não entender o estado novo: tentar de novo não adianta.
  const [updated, setUpdated] = useState(false)
  useEffect(() => void siteUpdated().then(setUpdated), [])
  return (
    <p className="carregando" role="alert">
      <button type="button" className="botao-leve" onClick={updated ? () => window.location.reload() : onReset}>
        {updated ? 'Recarregar / Reload' : 'Tentar de novo / Try again'}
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
        return <LiveErrorFallback onReset={reset} />
      }}
    >
      {children}
    </ErrorBoundary>
  )
}

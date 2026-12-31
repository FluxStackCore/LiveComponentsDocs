'use client'
// Fallback padrão do <ErrorBoundary> (arquivo próprio para o Fast Refresh).

export function DefaultErrorFallback({ onReset }: { error: Error; onReset: () => void }) {
  return (
    <p className="carregando" role="alert">
      <button type="button" className="botao-leve" onClick={onReset}>
        Tentar de novo / Try again
      </button>
    </p>
  )
}

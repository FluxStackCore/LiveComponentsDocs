'use client'
// Deixa uma parte da página para quando ela aparecer na tela: a conexão Live e, com `lazy`, também o código dela.
// O servidor desenha tudo, e o React mantém esse HTML até lá.
//
//   const Demo = lazy(() => import('./Demo')) // fora do componente, num arquivo 'use client'
//   <QuandoPerto antes={<div className="demo-vazia" />}><Demo /></QuandoPerto>
import { Suspense, use, useEffect, useRef, useState, type ReactNode } from 'react'
import { LiveErrorBoundary } from '../components/LiveErrorBoundary'

function criarEspera() {
  let chegar = () => {}
  const chegada = new Promise<void>((resolve) => {
    chegar = resolve
  })
  return { chegada, chegar }
}

function Depois({ de, children }: { de: Promise<void>; children: ReactNode }) {
  if (typeof window !== 'undefined') use(de)
  return children
}

/** `antes` só aparece a quem chega por um link do site, sem o HTML do servidor: dê a ele a altura do conteúdo. */
export function QuandoPerto({ antes, children }: { antes: ReactNode; children: ReactNode }) {
  const lugar = useRef<HTMLDivElement>(null)
  const [{ chegada, chegar }] = useState(criarEspera)
  const [primeiros] = useState(children)
  // A página mudou (outro idioma, por exemplo). O React só a mostra com este trecho pronto: esperar mais a prenderia.
  if (children !== primeiros) chegar()
  useEffect(() => {
    const vigia = new IntersectionObserver((visto) => visto.some(({ isIntersecting }) => isIntersecting) && chegar())
    if (lugar.current) vigia.observe(lugar.current)
    return () => vigia.disconnect()
  }, [chegar])
  return (
    <div ref={lugar}>
      <LiveErrorBoundary>
        <Suspense fallback={antes}>
          <Depois de={chegada}>{children}</Depois>
        </Suspense>
      </LiveErrorBoundary>
    </div>
  )
}

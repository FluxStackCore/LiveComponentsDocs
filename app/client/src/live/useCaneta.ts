'use client'
// A caneta: junta os pontos do dedo ou do mouse e manda o traço umas 25 vezes por segundo. O seu traço aparece na hora,
// sem esperar o servidor.
import { type PointerEvent, useEffect, useRef, useState } from 'react'
import type { LiveQuadro } from '@server/live/LiveQuadro'
import type { Traco } from '@server/live/rooms/QuadroRoom'

const ENVIO_MS = 40
/** Traço comprido demais continua noutro. */
const PONTOS = 300

interface Quadro {
  $ready: boolean
  $state: typeof LiveQuadro.defaultState
  $componentId: string | null
  riscar: (traco: { n: number; pontos: number[] }) => Promise<unknown>
}
interface Riscando {
  n: number
  pontos: number[]
  enviado: number
}

export function useCaneta(live: Quadro, exemplo?: number[] | undefined) {
  const vivo = useRef(live)
  vivo.current = live
  const atual = useRef<Riscando>(undefined)
  const proximo = useRef(1)
  const mexeu = useRef(false)
  const [meu, setMeu] = useState<Record<string, Traco>>({})

  function mostrar({ n, pontos }: Riscando) {
    const { $state, $componentId } = vivo.current
    setMeu({ [`${$componentId}-${n}`]: { quem: $state.quem, cor: $state.cor, pontos: [...pontos] } })
  }
  function mandar({ n, pontos }: Riscando) {
    return vivo.current.riscar({ n, pontos: [...pontos] }).catch(() => {})
  }
  function comecar(x: number, y: number) {
    // Com um ponto só não há linha: o toque sem arrastar vira um pingo.
    atual.current = { n: proximo.current++, pontos: [x, y, x + 0.1, y], enviado: 0 }
    mostrar(atual.current)
  }
  function seguir(x: number, y: number) {
    const traco = atual.current
    if (!traco) return
    traco.pontos.push(x, y)
    mostrar(traco)
    const agora = performance.now()
    if (agora - traco.enviado < ENVIO_MS) return
    traco.enviado = agora
    void mandar(traco)
    if (traco.pontos.length < PONTOS) return
    soltar()
    comecar(x, y)
  }
  function soltar() {
    const traco = atual.current
    if (!traco) return
    atual.current = undefined
    // Quando o servidor já tem o traço inteiro, vale o dele.
    void mandar(traco).then(() => setMeu((antes) => (Object.keys(antes)[0]?.endsWith(`-${traco.n}`) ? {} : antes)))
  }

  const { codigo } = live.$state
  // biome-ignore lint/correctness/useExhaustiveDependencies: uma vez, ao entrar no quadro
  useEffect(() => {
    if (!codigo || !exemplo || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let i = 0
    const relogio = setInterval(() => {
      const [x, y] = [exemplo[i], exemplo[i + 1]]
      if (mexeu.current || x === undefined || y === undefined) {
        clearInterval(relogio)
        if (!mexeu.current) soltar()
      } else if (i === 0) comecar(x, y)
      else seguir(x, y)
      i += 2
    }, 30)
    return () => clearInterval(relogio)
  }, [codigo])

  const onde = ({ currentTarget, clientX, clientY }: PointerEvent): [number, number] => {
    const { left, top, width } = currentTarget.getBoundingClientRect()
    return [clientX - left, clientY - top].map((v) => Math.round((v / width) * 1000) / 10) as [number, number]
  }
  return {
    meu,
    gestos: {
      onPointerDown(evento: PointerEvent) {
        if (!vivo.current.$state.codigo || evento.button !== 0) return
        mexeu.current = true
        soltar()
        evento.currentTarget.setPointerCapture(evento.pointerId)
        comecar(...onde(evento))
      },
      onPointerMove: (evento: PointerEvent) => mexeu.current && seguir(...onde(evento)),
      onPointerUp: soltar,
      onPointerCancel: soltar,
    },
  }
}

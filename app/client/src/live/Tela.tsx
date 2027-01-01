'use client'
import { useEffect } from 'react'
import { Live } from '@/core/client'
import { LiveQuadro } from '@server/live/LiveQuadro'
import type { QuadroRoom, Traco } from '@server/live/rooms/QuadroRoom'
import { useCaneta } from './useCaneta'
import { useEstadoDaSala } from './useEstadoDaSala'

interface Props {
  codigo: string
  quem: string
  cor: number
  limpar: string
  /** Desenha isto sozinha ao abrir. */
  exemplo?: number[] | undefined
  aoVer?: (quem: string, tracos: [id: string, traco: Traco][]) => void
}

/** Uma tela do quadro. As outras, aqui do lado ou no celular, são este mesmo componente. */
export function Tela({ codigo, quem, cor, limpar, exemplo, aoVer }: Props) {
  const live = Live.use(LiveQuadro, { persistState: false })
  const { tracos = {} } = useEstadoDaSala((sala) => live.$room<QuadroRoom>(sala), `quadro:${codigo}`)
  const caneta = useCaneta(live, exemplo)

  const { $ready } = live
  // biome-ignore lint/correctness/useExhaustiveDependencies: uma vez por conexão
  useEffect(() => {
    if ($ready && codigo) live.entrar({ codigo, quem, cor }).catch(() => {})
  }, [$ready, codigo])

  const todos = Object.entries({ ...tracos, ...caneta.meu })
  useEffect(() => aoVer?.(quem, todos))

  return (
    <figure className="tela" data-cor={cor}>
      <figcaption>
        {quem}
        <button type="button" disabled={!live.$ready} onClick={() => void live.limpar()}>
          {limpar}
        </button>
      </figcaption>
      <svg viewBox="0 0 100 75" role="img" aria-label={quem} {...caneta.gestos}>
        {todos.map(([id, traco]) => (
          <polyline key={id} data-cor={traco.cor} points={traco.pontos.join(' ')} />
        ))}
      </svg>
    </figure>
  )
}

'use client'
import { useRef, type PointerEvent } from 'react'
import { Live } from '@/core/client'
import { LiveCursores } from '@server/live/LiveCursores'
import { createT } from '../framework/translate'
import type { TextsOf } from '../messages'

const INTERVALO_MS = 40

export function Cursores({ textos }: { textos: TextsOf<'demos'> }) {
  const t = createT(textos)
  const live = Live.use(LiveCursores, { persistState: false })
  const ultimo = useRef(0)
  const outros = Object.entries(live.$state.outros)

  function aoMover({ currentTarget, clientX, clientY, timeStamp }: PointerEvent) {
    if (!live.$ready || timeStamp - ultimo.current < INTERVALO_MS) return
    ultimo.current = timeStamp
    const { left, top, width, height } = currentTarget.getBoundingClientRect()
    // Perder um movimento não faz falta: vem outro logo atrás.
    live.mover({ x: ((clientX - left) / width) * 100, y: ((clientY - top) / height) * 100 }).catch(() => {})
  }

  return (
    <div className="cursores" onPointerMove={aoMover}>
      <p>
        {t('cursores')}
        <small>{t('cursoresDica')}</small>
      </p>
      {outros.map(([id, { x, y, cor }]) => (
        <svg key={id} className="cursor" data-cor={cor} style={{ left: `${x}%`, top: `${y}%` }} viewBox="0 0 24 24" aria-hidden>
          <path d="M4 2l16 10-7 1.6L9.6 21z" />
        </svg>
      ))}
      <output className="gente" data-viva={live.$ready || undefined}>
        {live.$ready ? t('cursoresOutros', { count: outros.length + 1 }) : t('conectando')}
      </output>
    </div>
  )
}

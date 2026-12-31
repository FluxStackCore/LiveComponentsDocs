'use client'
import { useState } from 'react'
import { Live } from '@/core/client'
import { LiveLatencia } from '@server/live/LiveLatencia'
import { createT } from '../framework/translate'
import type { TextsOf } from '../messages'

const VEZES = 5

export function Latencia({ textos }: { textos: TextsOf<'demos'> }) {
  const t = createT(textos)
  const live = Live.use(LiveLatencia, { persistState: false })
  const [tempos, setTempos] = useState<number[]>([])

  async function medir() {
    const novos: number[] = []
    for (let i = 0; i < VEZES; i++) {
      const inicio = performance.now()
      await live.eco()
      novos.push(Math.round(performance.now() - inicio))
      setTempos([...novos])
    }
  }

  return (
    <div className="ficha">
      <button type="button" className="botao-leve" disabled={!live.$ready} onClick={() => void medir()}>
        {t('medir')}
      </button>
      <output>{tempos.length > 0 ? tempos.map((ms) => `${ms} ms`).join(', ') : t('medirTexto')}</output>
    </div>
  )
}

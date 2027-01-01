'use client'
import { Live } from '@/core/client'
import { LiveContador } from '@server/live/LiveContador'
import { createT } from '../framework/translate'
import type { TextsOf } from '../messages'

export function Contador({ textos }: { textos: TextsOf<'demos'> }) {
  const t = createT(textos)
  const contador = Live.use(LiveContador)
  return (
    <div className="flex gap-3 p-4">
      <button disabled={!contador.$ready} onClick={() => void contador.somar()} className="botao">
        {t('somar', { total: contador.$state.total })}
      </button>
      <button disabled={!contador.$ready} onClick={() => void contador.zerar()} className="botao-leve">
        {t('zerar')}
      </button>
    </div>
  )
}

'use client'
import { Live } from '@/core/client'
import { LiveContador } from '@server/live/LiveContador'

export function Contador() {
  const contador = Live.use(LiveContador)
  return (
    <div className="flex gap-3 p-4">
      <button disabled={!contador.$ready} onClick={() => void contador.somar()} className="botao">
        Somar: {contador.$state.total}
      </button>
      <button disabled={!contador.$ready} onClick={() => void contador.zerar()} className="botao-leve">
        Zerar
      </button>
    </div>
  )
}

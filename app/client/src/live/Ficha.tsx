'use client'
import { Live } from '@/core/client'
import { LiveFicha } from '@server/live/LiveFicha'
import { createT } from '../framework/translate'
import type { TextsOf } from '../messages'

export function Ficha({ textos }: { textos: TextsOf<'demos'> }) {
  const t = createT(textos)
  const ficha = Live.use(LiveFicha, { persistState: false })
  return (
    <div className="ficha">
      <label>
        {t('nome')}
        <input {...ficha.$field('nome', { syncOn: 'blur' })} placeholder={t('nomeExemplo')} maxLength={60} />
      </label>
      <p>
        {t('recebido')}: <output>{JSON.stringify(ficha.$state.nome) === '""' ? t('vazio') : JSON.stringify(ficha.$state.nome)}</output>
      </p>
    </div>
  )
}

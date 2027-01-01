'use client'
import { Live } from '@/core/client'
import { LiveRelogio } from '@server/live/LiveRelogio'
import { createT } from '../framework/translate'
import type { TextsOf } from '../messages'

const FUSOS = { 'America/Sao_Paulo': 'São Paulo', 'America/New_York': 'New York', 'Europe/Lisbon': '', 'Asia/Tokyo': 'Tokyo' }

export function Relogio({ textos }: { textos: TextsOf<'demos'> }) {
  const t = createT(textos)
  const relogio = Live.use(LiveRelogio, { persistState: false })
  const { hora, fuso, andando } = relogio.$state
  return (
    <div className="relogio">
      <time aria-label={t('relogio')}>{hora}</time>
      <button type="button" className="botao-leve" disabled={!relogio.$ready} onClick={() => void relogio.alternar()}>
        {t(andando ? 'pausar' : 'retomar')}
      </button>
      <label>
        {t('fuso')}{' '}
        <select value={fuso} disabled={!relogio.$ready} onChange={({ target }) => void relogio.mudarFuso(target.value)}>
          {Object.entries(FUSOS).map(([valor, nome]) => (
            <option key={valor} value={valor}>
              {nome || t('lisboa')}
            </option>
          ))}
        </select>
      </label>
    </div>
  )
}

'use client'
import { Live } from '@/core/client'
import { LiveRoda } from '@server/live/LiveRoda'
import { createT } from '../framework/translate'
import type { TextsOf } from '../messages'
import { INSTRUMENTOS, TEMPOS } from './som'
import { useCompasso } from './useCompasso'

export function Roda({ textos, janela }: { textos: TextsOf<'roda'>; janela?: string }) {
  const t = createT(textos)
  const roda = Live.use(LiveRoda)
  const { casas, pessoas } = roda.$state
  const { tempo, tocando, alternar } = useCompasso(casas)

  return (
    <section className="roda" aria-label={t('tituloJanela')}>
      {INSTRUMENTOS.map(({ nome }, linha) => (
        <div key={nome} className="roda-linha" role="group" aria-label={t(nome)}>
          <span className="roda-nome">{t(nome)}</span>
          {Array.from({ length: TEMPOS }, (_, coluna) => {
            const casa = `${linha}-${coluna}`
            return (
              <button
                key={casa}
                type="button"
                className="casa"
                data-cor={casas[casa] || undefined}
                data-agora={tempo === coluna || undefined}
                aria-pressed={Boolean(casas[casa])}
                aria-label={t('casa', { instrumento: t(nome), tempo: coluna + 1 })}
                disabled={!roda.$ready}
                onClick={() => void roda.tocar(casa)}
              />
            )
          })}
        </div>
      ))}
      <div className="roda-pe">
        <button type="button" className="botao" onClick={alternar}>
          {t(tocando ? 'parar' : 'tocar')}
        </button>
        <button type="button" className="botao-leve" disabled={!roda.$ready} onClick={() => void roda.recomecar()}>
          {t('limpar')}
        </button>
        {janela && (
          <button
            type="button"
            className="botao-leve"
            onClick={() => window.open(janela, '_blank', 'width=720,height=460')}
          >
            {t('janela')}
          </button>
        )}
        <output className="gente" data-viva={roda.$ready || undefined}>
          {roda.$ready ? t('pessoas', { count: pessoas }) : t('conectando')}
        </output>
      </div>
      {janela && <p className="roda-dica">{t('dica')}</p>}
    </section>
  )
}

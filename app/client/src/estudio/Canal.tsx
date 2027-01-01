'use client'
// Uma faixa: a cabeça dela na linha do tempo, os botões de som e o menu que cria outra.
import { memo, type RefObject, useState } from 'react'
import { combinam } from '@shared/estudio/arranjo'
import { ehKit, type Faixa, LIMITES, type Som, SONS } from '@shared/estudio/musica'
import { Deslizante, Desenho, Menu, type Traduzir } from './pecas'
import type { Sala } from './useSala'
import type { SomDoEstudio } from './useSom'

interface PropsDaCabeca {
  faixa: Faixa
  escolhida: boolean
  solo: boolean
  /** A cor e o nome de cada outra pessoa que está nesta faixa. */
  aqui: string[]
  t: Traduzir
  mudar: Sala['mudarFaixa']
  escolher: (id: string) => void
  alternarSolo: (id: string) => void
  /** A gravação do instrumento ainda está sendo baixada. */
  chegando: boolean
  medidores: RefObject<Map<string, HTMLElement>>
}
/** Não se refaz quando a linha do tempo muda: só quando algo desta faixa muda. */
export const Cabeca = memo(
  function Cabeca({
    faixa,
    escolhida,
    solo,
    aqui,
    t,
    mudar,
    escolher,
    alternarSolo,
    chegando,
    medidores,
  }: PropsDaCabeca) {
    const nome = faixa.nome || t(`som_${faixa.som}`)
    return (
      <div className="est-cabeca" data-cor={faixa.cor} data-escolhida={escolhida || undefined}>
        <i
          ref={(elemento) => {
            if (!elemento) return
            medidores.current.set(faixa.id, elemento)
            return () => void medidores.current.delete(faixa.id)
          }}
          className="est-medidor"
        />
        {chegando && (
          <span className="est-chegando" role="status" title={t('somChegando', { nome })}>
            <span className="est-so-leitor">{t('somChegando', { nome })}</span>
          </span>
        )}
        <button type="button" className="est-nome" aria-pressed={escolhida} onClick={() => escolher(faixa.id)}>
          <strong>{nome}</strong>
          {nome !== t(`som_${faixa.som}`) && <small>{t(`som_${faixa.som}`)}</small>}
        </button>
        {aqui.map((pessoa) => {
          const [cor, ...nome] = pessoa.split(' ')
          return (
            <span key={pessoa} className="est-aqui" data-cor={cor} title={t('estaAqui', { nome: nome.join(' ') })}>
              {[...nome.join('')][0]}
            </span>
          )
        })}
        <button
          type="button"
          className="est-mudo"
          aria-pressed={faixa.mudo}
          aria-label={t('mudoDe', { nome })}
          title={t('mudo')}
          onClick={() => mudar(faixa.id, { mudo: !faixa.mudo })}
        >
          M
        </button>
        <button
          type="button"
          className="est-solo"
          aria-pressed={solo}
          aria-label={t('soloDe', { nome })}
          title={t('solo')}
          onClick={() => alternarSolo(faixa.id)}
        >
          S
        </button>
        <Deslizante
          mudo
          rotulo={t('volumeDe', { nome })}
          valor={faixa.volume}
          padrao={0.8}
          aoMudar={(volume) => mudar(faixa.id, { volume })}
        />
      </div>
    )
  },
  (antes, depois) =>
    (Object.keys(depois) as (keyof PropsDaCabeca)[]).every((prop) =>
      prop === 'aqui' ? antes.aqui.join() === depois.aqui.join() : Object.is(antes[prop], depois[prop]),
    ),
)

const FAMILIAS = [...Map.groupBy(SONS, ({ familia }) => familia)]

/** Três notas no instrumento, só para quem clicou. Passam pelo canal de uma faixa que já existe. */
function tocarAmostra(som: SomDoEstudio, faixa: Faixa, id: Som) {
  const notas =
    id === 'percussao' ? [87, 54, 67] : ehKit(id) ? [36, 42, 38] : GRAVES.has(id) ? [36, 40, 43] : [60, 64, 67]
  notas.forEach((n, vez) => setTimeout(() => som.provar({ ...faixa, som: id }, n), vez * 190))
}
const GRAVES: ReadonlySet<Som> = new Set(SONS.flatMap(({ id, familia }) => (familia === 'graves' ? [id] : [])))

export function NovaFaixa({
  sala,
  som,
  t,
  escolher,
}: {
  sala: Sala
  som: SomDoEstudio
  t: Traduzir
  escolher: (id: string) => void
}) {
  const criar = (id: Som) => void sala.novaFaixa(id).then((nova) => nova && escolher(nova))
  const emprestada = sala.faixas.find(({ mudo }) => !mudo)
  if (sala.faixas.length >= LIMITES.faixas)
    return <p className="est-nota">{t('faixasCheias', { count: LIMITES.faixas })}</p>
  return (
    <Menu
      nome={
        <>
          <Desenho nome="mais" />
          {t('novaFaixa')}
        </>
      }
      className="est-nova"
    >
      <div className="est-sons">
        {FAMILIAS.map(([familia, sons]) => (
          <section key={familia} aria-label={t(`familia_${familia}`)}>
            <h3>{t(`familia_${familia}`)}</h3>
            {sons.map(({ id }) => (
              <div key={id}>
                <button type="button" data-fecha disabled={!sala.pronta} onClick={() => criar(id)}>
                  {t(`som_${id}`)}
                </button>
                {emprestada && (
                  <button
                    type="button"
                    className="est-ouvir"
                    aria-label={t('ouvir', { nome: t(`som_${id}`) })}
                    title={t('ouvir', { nome: t(`som_${id}`) })}
                    onClick={() => tocarAmostra(som, emprestada, id)}
                  >
                    <Desenho nome="tocar" />
                  </button>
                )}
              </div>
            ))}
          </section>
        ))}
      </div>
      {emprestada && <p className="est-nota">{t('ouvirDica')}</p>}
    </Menu>
  )
}

/** Os botões da faixa escolhida, ao lado do editor. */
export function Canal({
  faixa,
  temBlocos,
  sala,
  som,
  t,
}: {
  faixa: Faixa
  temBlocos: boolean
  sala: Sala
  som: SomDoEstudio
  t: Traduzir
}) {
  const mudar = (mudanca: Partial<Omit<Faixa, 'id'>>) => sala.mudarFaixa(faixa.id, mudanca)
  const [certeza, setCerteza] = useState(false)
  const porCento = (valor: number) => `${Math.round(valor * 100)}%`
  const lado = (valor: number) =>
    Math.abs(valor) < 0.02
      ? t('centro')
      : `${valor < 0 ? t('esquerda') : t('direita')} ${Math.round(Math.abs(valor) * 100)}`
  return (
    <section className="est-canal" data-cor={faixa.cor} aria-label={t('mixagem')}>
      <label className="est-escolha">
        <span>{t('instrumento')}</span>
        <select
          value={faixa.som}
          onChange={({ currentTarget }) => {
            const novo = currentTarget.value as Som
            mudar({ som: novo })
            if (!som.tocando) tocarAmostra(som, faixa, novo)
          }}
        >
          {FAMILIAS.map(([familia, sons]) => {
            const servem = sons.filter(({ id }) => combinam(id, faixa.som))
            return (
              servem.length > 0 && (
                <optgroup key={familia} label={t(`familia_${familia}`)}>
                  {servem.map(({ id }) => (
                    <option key={id} value={id}>
                      {t(`som_${id}`)}
                    </option>
                  ))}
                </optgroup>
              )
            )
          })}
        </select>
      </label>
      <Deslizante
        rotulo={t('volume')}
        valor={faixa.volume}
        mostrar={porCento}
        padrao={0.8}
        aoMudar={(volume) => mudar({ volume })}
      />
      <Deslizante
        rotulo={t('lado')}
        valor={faixa.lado}
        min={-1}
        mostrar={lado}
        padrao={0}
        aoMudar={(novo) => mudar({ lado: novo })}
      />
      <Deslizante
        rotulo={t('brilho')}
        valor={faixa.brilho}
        mostrar={porCento}
        padrao={1}
        aoMudar={(brilho) => mudar({ brilho })}
      />
      <Deslizante
        rotulo={t('sala')}
        valor={faixa.sala}
        mostrar={porCento}
        padrao={0.15}
        aoMudar={(valor) => mudar({ sala: valor })}
      />
      <Deslizante rotulo={t('eco')} valor={faixa.eco} mostrar={porCento} padrao={0} aoMudar={(eco) => mudar({ eco })} />
      <button
        type="button"
        className="est-tirar"
        data-certeza={certeza || undefined}
        onBlur={() => setCerteza(false)}
        onClick={() => (certeza || !temBlocos ? sala.tirarFaixa(faixa.id) : setCerteza(true))}
      >
        {t(certeza ? 'tirarFaixaCerteza' : 'tirarFaixa')}
      </button>
    </section>
  )
}

'use client'
// As faixas e a linha do tempo: uma linha por instrumento, com as notas de todos os compassos.
import { memo, type PointerEvent, useEffect, useMemo, useRef, useState } from 'react'
import { COMPASSO, type Faixa, LIMITES, type Nota, type Som, SONS } from '@shared/estudio/musica'
import { Deslizante, Desenho, Menu, type Traduzir } from './pecas'
import { variaveis } from './util'
import type { Sala } from './useSala'
import type { SomDoEstudio } from './useSom'

export interface Janela {
  compasso: number
  quantos: number
}

/** As notas da faixa em miniatura. Só se refaz quando as notas dela mudam. */
const Miniatura = memo(function Miniatura({ notas, compassos }: { notas: Nota[]; compassos: number }) {
  const agudo = Math.max(...notas.map(({ n }) => n), 0)
  const graveNota = Math.min(...notas.map(({ n }) => n), 127)
  const altura = Math.max(8, agudo - graveNota + 1)
  const sobra = (altura - (agudo - graveNota + 1)) / 2
  const cheios = new Set(notas.flatMap(({ i, d }) => [Math.floor(i / COMPASSO), Math.floor((i + d - 1) / COMPASSO)]))
  return (
    <>
      <svg viewBox={`0 0 ${compassos} 1`} preserveAspectRatio="none" aria-hidden="true" className="est-blocos">
        {[...cheios].map((compasso) => (
          <rect key={compasso} x={compasso} y="0" width="1" height="1" />
        ))}
      </svg>
      <svg
        viewBox={`0 0 ${compassos * COMPASSO} ${altura}`}
        preserveAspectRatio="none"
        aria-hidden="true"
        className="est-miniatura"
      >
        {notas.map(({ id, i, d, n, v }) => (
          <rect
            key={id}
            x={i}
            y={agudo - n + sobra + 0.1}
            width={Math.max(5, d - 2)}
            height="0.8"
            opacity={0.45 + (v / 127) * 0.55}
          />
        ))}
      </svg>
    </>
  )
})

export function Faixas({
  sala,
  som,
  t,
  escolhida,
  escolher,
  solos,
  alternarSolo,
  janela,
  setJanela,
}: {
  sala: Sala
  som: SomDoEstudio
  t: Traduzir
  escolhida: string
  escolher: (id: string) => void
  solos: ReadonlySet<string>
  alternarSolo: (id: string) => void
  janela: Janela
  setJanela: (janela: Janela) => void
}) {
  const { faixas, notas, dados, trecho, pessoas } = sala
  const { compassos } = dados
  const { aoQuadro } = som
  const agulha = useRef<HTMLDivElement>(null)
  const medidores = useRef(new Map<string, HTMLElement>())
  const porFaixa = useMemo(() => Map.groupBy(notas, ({ f }) => f), [notas])
  const total = compassos * COMPASSO

  useEffect(
    () =>
      aoQuadro((ponto, mesa) => {
        if (agulha.current) agulha.current.style.left = `${(Math.max(0, ponto) / total) * 100}%`
        for (const [id, medidor] of medidores.current)
          medidor.style.setProperty('--nivel', (mesa?.nivel(id) ?? 0).toFixed(2))
      }),
    [aoQuadro, total],
  )

  const compassoEm = ({ currentTarget, clientX }: { currentTarget: Element; clientX: number }) => {
    const { left, width } = currentTarget.getBoundingClientRect()
    return Math.min(compassos - 1, Math.max(0, Math.floor(((clientX - left) / width) * compassos)))
  }

  // Na régua: clicar toca dali, arrastar marca o trecho que se repete.
  const [arrasto, setArrasto] = useState<{ de: number; ate: number } | null>(null)
  const naRegua = {
    onPointerDown(evento: PointerEvent<HTMLButtonElement>) {
      const de = compassoEm(evento)
      evento.currentTarget.setPointerCapture(evento.pointerId)
      setArrasto({ de, ate: de })
    },
    onPointerMove(evento: PointerEvent<HTMLButtonElement>) {
      if (arrasto) setArrasto({ ...arrasto, ate: compassoEm(evento) })
    },
    onPointerCancel: () => setArrasto(null),
    onPointerUp() {
      if (!arrasto) return
      setArrasto(null)
      const { de, ate } = arrasto
      if (de === ate) som.tocar(de * COMPASSO)
      else sala.repetir({ de: Math.min(de, ate) * COMPASSO, ate: (Math.max(de, ate) + 1) * COMPASSO })
    },
  }
  const marcado = arrasto
    ? { de: Math.min(arrasto.de, arrasto.ate) * COMPASSO, ate: (Math.max(arrasto.de, arrasto.ate) + 1) * COMPASSO }
    : trecho

  return (
    <section className="est-faixas" aria-label={t('faixas')} style={variaveis({ '--compassos': compassos })}>
      <div className="est-canto">
        <NovaFaixa sala={sala} t={t} escolher={escolher} />
        {trecho && (
          <button type="button" className="est-trecho-fora" onClick={() => sala.repetir(null)}>
            <Desenho nome="repetir" />
            {t('pararRepeticao')}
          </button>
        )}
      </div>
      <div className="est-rola">
        <button type="button" className="est-regua" aria-label={t('regua')} title={t('regua')} {...naRegua}>
          {Array.from({ length: compassos }, (_, compasso) => (
            <span key={compasso}>{compasso + 1}</span>
          ))}
          {marcado && (
            <i
              className="est-trecho"
              style={{
                left: `${(marcado.de / total) * 100}%`,
                width: `${((marcado.ate - marcado.de) / total) * 100}%`,
              }}
            />
          )}
        </button>
      </div>
      <div className="est-cabecas">
        {faixas.map((faixa) => (
          <Cabeca
            key={faixa.id}
            {...{ faixa, t, sala, escolher, alternarSolo }}
            escolhida={faixa.id === escolhida}
            solo={solos.has(faixa.id)}
            aqui={pessoas.filter((pessoa) => !pessoa.me && pessoa.faixa === faixa.id)}
            medidor={(elemento) => {
              if (elemento) medidores.current.set(faixa.id, elemento)
              else medidores.current.delete(faixa.id)
            }}
          />
        ))}
      </div>
      <div className="est-rola est-pistas">
        <div className="est-pistas-dentro">
          {faixas.map((faixa) => (
            <button
              key={faixa.id}
              type="button"
              className="est-pista"
              data-cor={faixa.cor}
              data-muda={faixa.mudo || undefined}
              data-escolhida={faixa.id === escolhida || undefined}
              aria-label={t('abrirFaixa', { nome: faixa.nome || t(`som_${faixa.som}`) })}
              onClick={(evento) => {
                escolher(faixa.id)
                // Pelo teclado não há posição: abre a faixa onde o editor já está.
                if (evento.detail === 0) return
                const compasso = Math.floor(compassoEm(evento) / janela.quantos) * janela.quantos
                setJanela({ ...janela, compasso })
              }}
            >
              <Miniatura notas={porFaixa.get(faixa.id) ?? VAZIA} compassos={compassos} />
              {faixa.id === escolhida && (
                <i
                  className="est-janela"
                  style={{
                    left: `${(janela.compasso / compassos) * 100}%`,
                    width: `${(janela.quantos / compassos) * 100}%`,
                  }}
                />
              )}
            </button>
          ))}
          <div ref={agulha} className="est-agulha" />
        </div>
      </div>
    </section>
  )
}
const VAZIA: Nota[] = []

function Cabeca({
  faixa,
  escolhida,
  solo,
  aqui,
  t,
  sala,
  escolher,
  alternarSolo,
  medidor,
}: {
  faixa: Faixa
  escolhida: boolean
  solo: boolean
  aqui: { id: string; nome?: string; cor?: number }[]
  t: Traduzir
  sala: Sala
  escolher: (id: string) => void
  alternarSolo: (id: string) => void
  medidor: (elemento: HTMLElement | null) => void
}) {
  const nome = faixa.nome || t(`som_${faixa.som}`)
  return (
    <div className="est-cabeca" data-cor={faixa.cor} data-escolhida={escolhida || undefined}>
      <i ref={medidor} className="est-medidor" />
      <button type="button" className="est-nome" aria-pressed={escolhida} onClick={() => escolher(faixa.id)}>
        <strong>{nome}</strong>
        {nome !== t(`som_${faixa.som}`) && <small>{t(`som_${faixa.som}`)}</small>}
      </button>
      {aqui.map((pessoa) => (
        <span
          key={pessoa.id}
          className="est-aqui"
          data-cor={pessoa.cor}
          title={t('estaAqui', { nome: pessoa.nome ?? '?' })}
        >
          {[...(pessoa.nome ?? '?')][0]}
        </span>
      ))}
      <button
        type="button"
        className="est-mudo"
        aria-pressed={faixa.mudo}
        aria-label={t('mudoDe', { nome })}
        title={t('mudo')}
        onClick={() => sala.mudarFaixa(faixa.id, { mudo: !faixa.mudo })}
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
        aoMudar={(volume) => sala.mudarFaixa(faixa.id, { volume })}
      />
    </div>
  )
}

function NovaFaixa({ sala, t, escolher }: { sala: Sala; t: Traduzir; escolher: (id: string) => void }) {
  const criar = (som: Som) => void sala.novaFaixa(som).then((id) => id && escolher(id))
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
        {SONS.map(({ id }) => (
          <button key={id} type="button" data-fecha disabled={!sala.pronta} onClick={() => criar(id)}>
            {t(`som_${id}`)}
          </button>
        ))}
      </div>
    </Menu>
  )
}

/** Os botões da faixa escolhida, ao lado do editor. */
export function Canal({ faixa, sala, t }: { faixa: Faixa; sala: Sala; t: Traduzir }) {
  const mudar = (mudanca: Partial<Omit<Faixa, 'id'>>) => sala.mudarFaixa(faixa.id, mudanca)
  const [certeza, setCerteza] = useState(false)
  const temNotas = sala.notas.some(({ f }) => f === faixa.id)
  const porCento = (valor: number) => `${Math.round(valor * 100)}%`
  const lado = (valor: number) =>
    Math.abs(valor) < 0.02
      ? t('centro')
      : `${valor < 0 ? t('esquerda') : t('direita')} ${Math.round(Math.abs(valor) * 100)}`
  return (
    <section className="est-canal" data-cor={faixa.cor} aria-label={t('mixagem')}>
      <label className="est-escolha">
        <span>{t('instrumento')}</span>
        <select value={faixa.som} onChange={({ currentTarget }) => mudar({ som: currentTarget.value as Som })}>
          {/* Kit e melódico não trocam entre si: as notas de um não dizem nada no outro. */}
          {SONS.filter(
            ({ id, kit }) => id === faixa.som || (!kit && !SONS.find((outro) => outro.id === faixa.som)?.kit),
          ).map(({ id }) => (
            <option key={id} value={id}>
              {t(`som_${id}`)}
            </option>
          ))}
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
        onClick={() => (certeza || !temNotas ? sala.tirarFaixa(faixa.id) : setCerteza(true))}
      >
        {t(certeza ? 'tirarFaixaCerteza' : 'tirarFaixa')}
      </button>
    </section>
  )
}

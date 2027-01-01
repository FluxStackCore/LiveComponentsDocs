'use client'
// Tocar ao vivo: o teclado da tela, o do computador e um teclado MIDI de verdade.
import { type PointerEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { type Dados, ehKit, ESCALAS, type Faixa, PECAS } from '@shared/estudio/musica'
import { ehPreta, nomeDaNota } from './notas'
import { BotaoDesenho, type Traduzir } from './pecas'
import { variaveis } from './util'
import type { SomDoEstudio } from './useSom'
import { useAtual } from './useAtual'

/** Pela posição da tecla, e não pela letra: serve em qualquer teclado. */
const TECLAS = [
  ...['KeyA', 'KeyW', 'KeyS', 'KeyE', 'KeyD', 'KeyF', 'KeyT', 'KeyG', 'KeyY', 'KeyH', 'KeyU', 'KeyJ'],
  ...['KeyK', 'KeyO', 'KeyL', 'KeyP', 'Semicolon'],
]
const TECLAS_KIT = ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon', 'Quote']
const LETRA: Record<string, string> = { Semicolon: 'Ç', Quote: '´' }
const letraDe = (codigo: string | undefined) => (codigo ? (LETRA[codigo] ?? codigo.replace('Key', '')) : '')
const OITAVAS = 3

type EstadoMidi = { tipo: 'desligado' | 'sem' | 'negado' | 'vazio' } | { tipo: 'ligado'; nomes: string[] }

export function Teclado({
  faixa,
  dados,
  som,
  t,
  tocarTecla,
}: {
  faixa: Faixa
  dados: Dados
  som: SomDoEstudio
  t: Traduzir
  /** Espaço, no teclado do computador. */
  tocarTecla: () => void
}) {
  const kit = ehKit(faixa.som)
  const [oitava, setOitava] = useState(4)
  const [naEscala, setNaEscala] = useState(false)
  const base = (oitava + 1) * 12

  // Baixo e grave vivem duas oitavas abaixo dos outros.
  const { som: instrumento } = faixa
  useEffect(() => setOitava(instrumento === 'baixo' || instrumento === 'grave' ? 2 : 4), [instrumento])

  /** Com a trava, tecla fora da escala toca a vizinha de baixo que está nela. */
  const ajustada = useCallback(
    (n: number) => {
      if (!naEscala || kit) return n
      const graus = new Set<number>(ESCALAS[dados.escala])
      for (let perto = n; perto > n - 12; perto--) if (graus.has((perto - dados.tom + 120) % 12)) return perto
      return n
    },
    [naEscala, kit, dados.escala, dados.tom],
  )

  const atual = useAtual({ faixa, som, base, kit, ajustada, tocarTecla })

  // ─── O teclado do computador ───────────────────────────────────────────────

  useEffect(() => {
    const presas = new Map<string, { f: string; n: number }>()
    const desce = (evento: KeyboardEvent) => {
      if (evento.repeat || evento.ctrlKey || evento.metaKey || evento.altKey) return
      if (
        evento.target instanceof Element &&
        evento.target.closest('input:not([type=range]):not([type=checkbox]), select, textarea, dialog')
      )
        return
      const { faixa, som, base, kit, ajustada, tocarTecla } = atual.current
      if (evento.code === 'Space') {
        // Num botão focado, o espaço é dele.
        if (evento.target instanceof Element && evento.target.closest('button, summary, a, input')) return
        evento.preventDefault()
        return tocarTecla()
      }
      if (evento.code === 'KeyZ') return setOitava((antes) => Math.max(1, antes - 1))
      if (evento.code === 'KeyX') return setOitava((antes) => Math.min(6, antes + 1))
      const lugar = (kit ? TECLAS_KIT : TECLAS).indexOf(evento.code)
      if (lugar < 0) return
      const n = kit && ehKit(faixa.som) ? [...PECAS[faixa.som]].reverse()[lugar]?.n : ajustada(base + lugar)
      if (n === undefined) return
      evento.preventDefault()
      presas.set(evento.code, { f: faixa.id, n })
      som.apertar(faixa, n, evento.shiftKey ? 120 : 96)
    }
    const sobe = ({ code }: KeyboardEvent) => {
      const presa = presas.get(code)
      if (!presa) return
      presas.delete(code)
      atual.current.som.soltar(presa.f, presa.n)
    }
    window.addEventListener('keydown', desce)
    window.addEventListener('keyup', sobe)
    return () => {
      window.removeEventListener('keydown', desce)
      window.removeEventListener('keyup', sobe)
    }
  }, [])

  // ─── MIDI ──────────────────────────────────────────────────────────────────

  const [midi, setMidi] = useState<EstadoMidi>({ tipo: 'desligado' })
  const acesso = useRef<MIDIAccess>(undefined)
  const ligarMidi = useCallback(async () => {
    if (!navigator.requestMIDIAccess) return setMidi({ tipo: 'sem' })
    try {
      const aberto = await navigator.requestMIDIAccess()
      acesso.current = aberto
      const presas = new Map<number, { f: string; n: number }>()
      const noPedal = new Set<number>()
      let pedal = false
      const soltar = (tecla: number) => {
        const presa = presas.get(tecla)
        presas.delete(tecla)
        if (presa) atual.current.som.soltar(presa.f, presa.n)
      }
      const ouvir = ({ data }: MIDIMessageEvent) => {
        const [estado = 0, a = 0, b = 0] = data ?? []
        const comando = estado >> 4
        const { faixa, som, kit, ajustada } = atual.current
        if (comando === 9 && b > 0) {
          soltar(a)
          noPedal.delete(a)
          // Num kit, tecla sem peça no padrão MIDI cai numa das peças, pela ordem.
          const pecas = ehKit(faixa.som) ? [...PECAS[faixa.som]].reverse() : []
          const n = kit ? (pecas.find((peca) => peca.n === a) ?? pecas[a % pecas.length])?.n : ajustada(a)
          if (n === undefined) return
          presas.set(a, { f: faixa.id, n })
          som.apertar(faixa, n, b)
        } else if (comando === 8 || comando === 9) {
          if (pedal) noPedal.add(a)
          else soltar(a)
        } else if (comando === 0xb && a === 64) {
          pedal = b >= 64
          if (pedal) return
          for (const tecla of noPedal) soltar(tecla)
          noPedal.clear()
        }
      }
      const contar = () => {
        const entradas = [...aberto.inputs.values()].filter(({ state }) => state === 'connected')
        for (const entrada of entradas) entrada.onmidimessage = ouvir
        setMidi(
          entradas.length > 0
            ? { tipo: 'ligado', nomes: entradas.map(({ name }) => name ?? 'MIDI') }
            : { tipo: 'vazio' },
        )
      }
      aberto.onstatechange = contar
      contar()
    } catch {
      setMidi({ tipo: 'negado' })
    }
  }, [])
  // Quem já deixou uma vez não precisa clicar de novo.
  useEffect(() => {
    navigator.permissions
      ?.query({ name: 'midi' as PermissionName })
      .then(({ state }) => (state === 'granted' ? ligarMidi() : undefined))
      .catch(() => {})
    return () => {
      const aberto = acesso.current
      if (!aberto) return
      aberto.onstatechange = null
      for (const entrada of aberto.inputs.values()) entrada.onmidimessage = null
    }
  }, [ligarMidi])

  // ─── O teclado da tela ─────────────────────────────────────────────────────

  const dedos = useRef(new Map<number, { f: string; n: number }>())
  const tocarEm = (evento: PointerEvent<HTMLElement>) => {
    const alvo = document.elementFromPoint(evento.clientX, evento.clientY)?.closest<HTMLElement>('[data-n]')
    const caixa = alvo?.getBoundingClientRect()
    const n = alvo ? ajustada(Number(alvo.dataset.n)) : undefined
    const antes = dedos.current.get(evento.pointerId)
    if (antes?.n === n && antes) return
    if (antes) som.soltar(antes.f, antes.n)
    dedos.current.delete(evento.pointerId)
    if (n === undefined || !caixa) return
    dedos.current.set(evento.pointerId, { f: faixa.id, n })
    // Mais perto da ponta da tecla, mais forte.
    som.apertar(
      faixa,
      n,
      kit ? 104 : Math.round(56 + Math.min(1, Math.max(0, (evento.clientY - caixa.top) / caixa.height)) * 66),
    )
  }
  const largar = ({ pointerId }: PointerEvent) => {
    const antes = dedos.current.get(pointerId)
    if (antes) som.soltar(antes.f, antes.n)
    dedos.current.delete(pointerId)
  }
  const gestos = {
    onPointerDown(evento: PointerEvent<HTMLDivElement>) {
      if (evento.button !== 0) return
      // Sem a captura, o dedo desliza de uma tecla para a outra.
      if (evento.target instanceof Element && evento.target.hasPointerCapture(evento.pointerId))
        evento.target.releasePointerCapture(evento.pointerId)
      tocarEm(evento)
    },
    onPointerMove(evento: PointerEvent<HTMLDivElement>) {
      if (dedos.current.has(evento.pointerId)) tocarEm(evento)
    },
    onPointerUp: largar,
    onPointerCancel: largar,
    onPointerLeave: largar,
  }
  const pelasTeclas = (n: number) => ({
    // Enter ou espaço com a tecla focada: uma nota curta.
    onClick: ({ detail }: { detail: number }) => detail === 0 && som.provar(faixa, n),
  })
  const acesa = (n: number) => som.acesas.get(`${faixa.id}-${n}`)

  const notas = useMemo(
    () => Array.from({ length: OITAVAS * 12 + 1 }, (_, i) => base + i).filter((n) => n <= 127),
    [base],
  )
  const brancas = notas.filter((n) => !ehPreta(n))
  const graus = new Set<number>(ESCALAS[dados.escala])
  const foraDaEscala = (n: number) => !graus.has((n - dados.tom + 120) % 12) || undefined

  return (
    <section className="est-tocar-ao-vivo" data-cor={faixa.cor} aria-label={t('teclado')}>
      <div className="est-teclado-barra">
        <p>{t(kit ? 'dicaKit' : 'dicaTeclado')}</p>
        {!kit && (
          <>
            <div className="est-grupo">
              <BotaoDesenho
                desenho="antes"
                nome={t('oitavaAbaixo')}
                disabled={oitava <= 1}
                onClick={() => setOitava(oitava - 1)}
              />
              <output className="est-onde">{t('oitava', { numero: oitava })}</output>
              <BotaoDesenho
                desenho="depois"
                nome={t('oitavaAcima')}
                disabled={oitava >= 6}
                onClick={() => setOitava(oitava + 1)}
              />
            </div>
            <label className="est-marca">
              <input
                type="checkbox"
                checked={naEscala}
                disabled={dados.escala === 'todas'}
                onChange={({ currentTarget }) => setNaEscala(currentTarget.checked)}
              />
              {t('soNaEscala')}
            </label>
          </>
        )}
        <div className="est-midi" data-ligado={midi.tipo === 'ligado' || undefined}>
          {midi.tipo === 'ligado' ? (
            <output>{t('midiLigado', { nomes: midi.nomes.join(', ') })}</output>
          ) : (
            <>
              <button type="button" className="est-texto" onClick={() => void ligarMidi()}>
                {t('ligarMidi')}
              </button>
              {midi.tipo !== 'desligado' && <output>{t(`midi_${midi.tipo}`)}</output>}
            </>
          )}
        </div>
      </div>
      {ehKit(faixa.som) ? (
        <div className="est-almofadas" {...gestos}>
          {[...PECAS[faixa.som]].reverse().map(({ n, nome }, lugar) => (
            <button key={n} type="button" data-n={n} data-acesa={acesa(n)} {...pelasTeclas(n)}>
              {t(`peca_${nome}`)}
              <kbd>{letraDe(TECLAS_KIT[lugar])}</kbd>
            </button>
          ))}
        </div>
      ) : (
        <div className="est-piano" style={variaveis({ '--brancas': brancas.length })} {...gestos}>
          {notas.map((n) => {
            const preta = ehPreta(n)
            // A preta fica em cima da divisa das duas brancas vizinhas.
            const antes = notas.filter((outra) => outra < n && !ehPreta(outra)).length
            return (
              <button
                key={n}
                type="button"
                tabIndex={-1}
                data-n={n}
                data-preta={preta || undefined}
                data-fora={foraDaEscala(n)}
                data-acesa={acesa(n)}
                style={variaveis({ '--lugar': antes })}
                aria-label={nomeDaNota(n)}
                {...pelasTeclas(n)}
              >
                {n % 12 === 0 && <small>{nomeDaNota(n)}</small>}
                <kbd>{letraDe(TECLAS[n - base])}</kbd>
              </button>
            )
          })}
        </div>
      )}
    </section>
  )
}

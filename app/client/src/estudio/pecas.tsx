'use client'
// Peças pequenas que as telas do estúdio repartem.
import { type ReactNode, useEffect, useRef, useState } from 'react'
import type { Values } from '../framework/translate'
import type { TextsOf } from '../messages'
import { useAcalmado, variaveis } from './util'

export type Textos = TextsOf<'estudio'>
export type Traduzir = (chave: keyof Textos['messages'], valores?: Values) => string

const DESENHOS = {
  tocar: <path d="M7 4l13 8-13 8z" />,
  parar: <path d="M5 5h14v14H5z" />,
  gravar: <circle cx="12" cy="12" r="7" />,
  inicio: <path d="M5 5h3v14H5zM20 5v14L9 12z" />,
  metronomo: <path d="M9 3h6l4 18H5zM11 15l7-9 1.4 1.1L13.4 15zM8 17h8v1.6H8z" fillRule="evenodd" />,
  desfazer: <path d="M9 4L3 9.5 9 15v-3.6h5a3.3 3.3 0 010 6.6H8v2.6h6a5.9 5.9 0 000-11.8H9z" />,
  refazer: <path d="M15 4l6 5.5L15 15v-3.6h-5a3.3 3.3 0 000 6.6h6v2.6h-6a5.9 5.9 0 010-11.8h5z" />,
  repetir: <path d="M6 7h11V4l5 4.5-5 4.5v-3H8.5v4H6zM18 17H7v3l-5-4.5L7 11v3h8.500v-4H18z" />,
  mais: <path d="M10.5 4h3v6.500H20v3h-6.500V20h-3v-6.500H4v-3h6.500z" />,
  tirar: (
    <path d="M6.3 4.200L12 9.900l5.7-5.7 2.1 2.100L14.1 12l5.7 5.7-2.1 2.100L12 14.100l-5.7 5.7-2.1-2.100L9.9 12 4.2 6.300z" />
  ),
  antes: <path d="M15.5 4.500L8 12l7.5 7.5 1.8-1.800L11.6 12l5.7-5.700z" />,
  menos: <path d="M4 10.5h16v3H4z" />,
  tudo: <path d="M8 7v3.500h8V7l5 5-5 5v-3.500H8V17l-5-5z" />,
  depois: <path d="M8.5 4.500L16 12l-7.5 7.5-1.8-1.800L12.4 12 6.7 6.300z" />,
} as const

export function Desenho({ nome }: { nome: keyof typeof DESENHOS }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="est-desenho">
      {DESENHOS[nome]}
    </svg>
  )
}

/** Um botão só com desenho: o nome aparece ao passar o mouse e para quem usa leitor de tela. */
export function BotaoDesenho({
  desenho,
  nome,
  ativo,
  className = '',
  ...resto
}: {
  desenho: keyof typeof DESENHOS
  nome: string
  ativo?: boolean
  className?: string
  disabled?: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      className={`est-botao ${className}`}
      title={nome}
      aria-label={nome}
      aria-pressed={ativo}
      {...resto}
    >
      <Desenho nome={desenho} />
    </button>
  )
}

export function Deslizante({
  rotulo,
  valor,
  mostrar,
  aoMudar,
  padrao,
  min = 0,
  max = 1,
  passo = 0.01,
  mudo = false,
}: {
  rotulo: string
  valor: number
  mostrar?: (valor: number) => string
  aoMudar: (valor: number) => void
  /** Clicar duas vezes volta a este valor. */
  padrao?: number
  min?: number
  max?: number
  passo?: number
  /** Esconde o rótulo, que continua valendo para leitor de tela. */
  mudo?: boolean
}) {
  const acalmado = useAcalmado(aoMudar)
  const parte = ((valor - min) / (max - min)) * 100
  // Com o zero no meio (o lado), a cor sai do meio.
  const meio = min < 0 ? 50 : 0
  return (
    <label className="est-deslizante" data-mudo={mudo || undefined}>
      <span>{rotulo}</span>
      <input
        type="range"
        {...{ min, max, step: passo, value: valor }}
        aria-label={mudo ? rotulo : undefined}
        style={variaveis({ '--de': `${Math.min(meio, parte)}%`, '--ate': `${Math.max(meio, parte)}%` })}
        onChange={({ currentTarget }) => acalmado(currentTarget.valueAsNumber)}
        onDoubleClick={() => padrao !== undefined && aoMudar(padrao)}
      />
      {mostrar && <output>{mostrar(valor)}</output>}
    </label>
  )
}

/** Um campo de texto que só manda quando a pessoa termina. */
export function Campo({
  valor,
  aoMudar,
  jaEscrevendo = false,
  ...resto
}: {
  valor: string
  aoMudar: (valor: string) => void
  /** Aparece com o texto todo marcado, pronto para trocar. */
  jaEscrevendo?: boolean
  list?: string
  className?: string
  placeholder?: string
  maxLength?: number
  'aria-label'?: string
}) {
  const [texto, setTexto] = useState(valor)
  const [editando, setEditando] = useState(false)
  const campo = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (jaEscrevendo) campo.current?.select()
  }, [jaEscrevendo])
  useEffect(() => {
    if (!editando) setTexto(valor)
  }, [valor, editando])
  return (
    <input
      ref={campo}
      type="text"
      {...resto}
      value={texto}
      onFocus={() => setEditando(true)}
      onChange={({ currentTarget }) => setTexto(currentTarget.value)}
      onBlur={() => {
        setEditando(false)
        if (texto !== valor) aoMudar(texto)
      }}
      onKeyDown={(evento) => {
        if (evento.key === 'Enter') evento.currentTarget.blur()
      }}
    />
  )
}

/** Um número com botões de menos e mais, que também aceita digitar. */
export function Numero({
  rotulo,
  valor,
  min,
  max,
  passo = 1,
  aoMudar,
}: {
  rotulo: string
  valor: number
  min: number
  max: number
  passo?: number
  aoMudar: (valor: number) => void
}) {
  const ir = (novo: number) => {
    if (Number.isFinite(novo)) aoMudar(Math.min(max, Math.max(min, Math.round(novo))))
  }
  return (
    <div className="est-numero" role="group" aria-label={rotulo}>
      <span aria-hidden="true">{rotulo}</span>
      <button type="button" aria-label={`${rotulo} −`} disabled={valor <= min} onClick={() => ir(valor - passo)}>
        −
      </button>
      <Campo
        valor={String(valor)}
        aoMudar={(texto) => ir(Number(texto.replace(',', '.')))}
        aria-label={rotulo}
        maxLength={4}
      />
      <button type="button" aria-label={`${rotulo} +`} disabled={valor >= max} onClick={() => ir(valor + passo)}>
        +
      </button>
    </div>
  )
}

/** Um menu que fecha ao clicar fora, com Esc ou ao escolher. */
export function Menu({ nome, children, className = '' }: { nome: ReactNode; children: ReactNode; className?: string }) {
  const caixa = useRef<HTMLDetailsElement>(null)
  useEffect(() => {
    const fechar = (evento: Event) => {
      const menu = caixa.current
      if (!menu?.open) return
      if (evento instanceof KeyboardEvent ? evento.key === 'Escape' : !menu.contains(evento.target as Node))
        menu.open = false
    }
    document.addEventListener('pointerdown', fechar)
    document.addEventListener('keydown', fechar)
    return () => {
      document.removeEventListener('pointerdown', fechar)
      document.removeEventListener('keydown', fechar)
    }
  }, [])
  return (
    <details ref={caixa} className={`est-menu ${className}`}>
      <summary>{nome}</summary>
      <div
        className="est-menu-caixa"
        onClick={({ target }) => {
          if (caixa.current && target instanceof Element && target.closest('[data-fecha]')) caixa.current.open = false
        }}
      >
        {children}
      </div>
    </details>
  )
}

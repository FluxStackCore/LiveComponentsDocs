'use client'
// As duas telas lado a lado, o convite para o celular e o tempo que o traço levou de uma à outra.
import { useCallback, useEffect, useRef, useState } from 'react'
import type { Traco } from '@server/live/rooms/QuadroRoom'
import { createT } from '../framework/translate'
import type { TextsOf } from '../messages'
import { CODIGO, novoCodigo } from './codigo'
import { Tela } from './Tela'

const CHAVE = 'quadro'

/** Um coração, desenhado de uma vez só. */
const CORACAO = Array.from({ length: 81 }, (_, k) => {
  const a = (k / 80) * 2 * Math.PI
  const y = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)
  return [50 + 16 * Math.sin(a) ** 3 * 1.5, 35 - y * 1.5].map((v) => Math.round(v * 10) / 10)
}).flat()

/** O mesmo quadro ao recarregar a página, nesta aba. Só o novo começa com o coração. */
function quadroDaAba() {
  const novo = { codigo: novoCodigo(), exemplo: CORACAO }
  try {
    const codigo = sessionStorage.getItem(CHAVE) ?? ''
    if (CODIGO.test(codigo)) return { codigo, exemplo: undefined }
    sessionStorage.setItem(CHAVE, novo.codigo)
  } catch {}
  return novo
}

/** Quanto o último traço levou da tela em que nasceu à outra, passando pelo servidor. */
function useViagem() {
  const [ms, setMs] = useState<number | null>(null)
  const nasceram = useRef(new Map<string, number>())
  const ver = useCallback((quem: string, tracos: [id: string, traco: Traco][]) => {
    for (const [id, traco] of tracos) {
      const pedaco = `${id}:${traco.pontos.length}`
      const em = nasceram.current.get(pedaco)
      if (traco.quem === quem) {
        if (em === undefined) nasceram.current.set(pedaco, performance.now())
      } else if (em) {
        nasceram.current.set(pedaco, 0)
        setMs(Math.max(1, Math.round(performance.now() - em)))
      }
    }
  }, [])
  return { ms, ver }
}

export function Quadro({ textos, endereco }: { textos: TextsOf<'quadro'>; endereco: string }) {
  const t = createT(textos)
  const [{ codigo, exemplo }, setQuadro] = useState<{ codigo: string; exemplo?: number[] | undefined }>({ codigo: '' })
  useEffect(() => setQuadro(quadroDaAba()), [])
  const viagem = useViagem()

  return (
    <div className="quadro">
      <div className="quadro-telas">
        <Tela codigo={codigo} quem={t('tela1')} cor={1} limpar={t('limpar')} exemplo={exemplo} aoVer={viagem.ver} />
        <Tela codigo={codigo} quem={t('tela2')} cor={3} limpar={t('limpar')} aoVer={viagem.ver} />
      </div>
      <output className="quadro-viagem">{viagem.ms === null ? t('desenhe') : t('viagem', { ms: viagem.ms })}</output>
      <Convite codigo={codigo} endereco={endereco} textos={textos} />
    </div>
  )
}

/** O QR code para o celular virar a terceira tela. */
function Convite({ codigo, endereco, textos }: { codigo: string; endereco: string; textos: TextsOf<'quadro'> }) {
  const t = createT(textos)
  const [qr, setQr] = useState<{ url: string; lado: number; desenho: string }>()
  useEffect(() => {
    if (!codigo) return
    let vale = true
    const url = new URL(`${endereco}?q=${codigo}`, window.location.href).href
    void import('uqr').then(({ encode }) => {
      const { data, size } = encode(url, { border: 2 })
      const desenho = data
        .flatMap((linha, y) => linha.flatMap((preto, x) => (preto ? `M${x} ${y}h1v1h-1z` : [])))
        .join('')
      if (vale) setQr({ url, lado: size, desenho })
    })
    return () => {
      vale = false
    }
  }, [codigo, endereco])

  return (
    <div className="quadro-convite">
      <a href={qr?.url} target="_blank" rel="noopener" aria-label={t('abrir')}>
        <svg viewBox={`0 0 ${qr?.lado ?? 1} ${qr?.lado ?? 1}`} aria-hidden="true">
          <path d={qr?.desenho} />
        </svg>
      </a>
      <p>
        <span>
          <strong>{t('celular')}</strong> {t('celularTexto')}
        </span>
        <a href={qr?.url} target="_blank" rel="noopener">
          {t('abrir')}
        </a>
      </p>
    </div>
  )
}

'use client'
// A sala: entra, mostra o que o servidor tem e manda as mudanças. A tela muda na hora, sem esperar a resposta.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Live } from '@/core/client'
import { LiveEstudio } from '@server/live/LiveEstudio'
import type { EstudioRoom } from '@server/live/rooms/EstudioRoom'
import type { Exemplo } from '@shared/estudio/exemplos'
import {
  criarFaixa,
  DADOS,
  type Dados,
  type Faixa,
  LIMITES,
  type Musica,
  type Nota,
  type Som,
  type Transporte,
  type Trecho,
} from '@shared/estudio/musica'
import { isLiveError } from '@fluxstack/live-client'
import { createT } from '../framework/translate'
import { liveErrorOf } from '../lib/live-errors'
import type { Textos } from './pecas'
import { useAtual } from './useAtual'

const CODIGO = /^([a-z0-9]{12}|aberta)$/
const novoCodigo = () => crypto.randomUUID().replaceAll('-', '').slice(0, 12)
const PARADO: Transporte = { tocando: false, inicio: 0, de: 0 }
const PASSAROS = [
  'Sabiá',
  'Bem-te-vi',
  'Curió',
  'Tico-tico',
  'Uirapuru',
  'Canário',
  'Sanhaço',
  'Corruíra',
  'Azulão',
  'Pintassilgo',
]

export interface Quem {
  nome: string
  cor: number
}

// ─── O que fica neste navegador ──────────────────────────────────────────────
// Pode faltar (janela anônima, espaço cheio): o estúdio funciona igual.

function ler<T>(chave: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(chave) ?? 'null') as T | null
  } catch {
    return null
  }
}
function escrever(chave: string, valor: unknown) {
  try {
    localStorage.setItem(chave, JSON.stringify(valor))
  } catch {}
}
function lerQuem(): Quem {
  const guardado = ler<Partial<Quem>>('estudio-quem')
  const sorteio = Math.floor(Math.random() * PASSAROS.length)
  const nome = typeof guardado?.nome === 'string' && guardado.nome ? guardado.nome : (PASSAROS[sorteio] ?? 'Sabiá')
  return { nome, cor: typeof guardado?.cor === 'number' ? guardado.cor : 1 + Math.floor(Math.random() * 8) }
}

/** As cópias das últimas músicas em que a pessoa mexeu, para o caso de o servidor reiniciar. */
const COPIAS = 6
type Copias = { codigo: string; musica: Musica }[]
function guardarCopia(codigo: string, musica: Musica) {
  const outras = (ler<Copias>('estudio-copias') ?? []).filter((copia) => copia.codigo !== codigo)
  escrever('estudio-copias', [{ codigo, musica }, ...outras].slice(0, COPIAS))
}
const lerCopia = (codigo: string) => ler<Copias>('estudio-copias')?.find((copia) => copia.codigo === codigo)?.musica

// ─── Mudança que ainda não voltou do servidor ────────────────────────────────

/** Mostra a mudança na hora e a esquece quando o servidor responde: daí em diante vale o que ele tem. */
function usePendentes<T>() {
  const [mapa, setMapa] = useState<ReadonlyMap<string, { valor: T; vez: number }>>(new Map())
  const vez = useRef(0)
  const esperar = useCallback((itens: (readonly [string, T])[], resposta: Promise<unknown>) => {
    const minha = ++vez.current
    setMapa((antes) => new Map([...antes, ...itens.map(([id, valor]) => [id, { valor, vez: minha }] as const)]))
    const esquecer = () =>
      setMapa((antes) => {
        const resto = [...antes].filter(([, pendente]) => pendente.vez !== minha)
        return resto.length === antes.size ? antes : new Map(resto)
      })
    resposta.then(esquecer, esquecer)
  }, [])
  return [mapa, esperar] as const
}

interface Passo {
  por: Nota[]
  tirar: string[]
}

const RECUSAS = ['FORA', 'CODIGO', 'CHEIA', 'NOTAS', 'VAZIA', 'FAIXAS', 'CALMA'] as const

/** O servidor escreve as recusas dele em português; a tela as mostra no idioma dela, pelo código. */
function frase(erro: unknown, textos: Textos): string {
  const recusa = RECUSAS.find((codigo) => isLiveError(erro, codigo))
  if (!recusa) return liveErrorOf(erro, textos.lang)
  return createT(textos)(`erro_${recusa}`, { notas: LIMITES.notas, faixas: LIMITES.faixas })
}

export function useSala(textos: Textos) {
  const live = Live.use(LiveEstudio, { persistState: false })
  const vivo = useAtual(live)
  const { codigo, estudio } = live.$state
  const pronta = live.$ready && codigo !== '' && estudio !== null

  const [aviso, setAviso] = useState('')
  const [cheia, setCheia] = useState(false)
  const [quem, setQuem] = useState<Quem>({ nome: '', cor: 1 })

  const tentar = useCallback(<T>(acao: Promise<T>): Promise<T | undefined> => {
    return acao.catch((erro: unknown) => {
      setAviso(frase(erro, textos))
      return undefined
    })
  }, [textos])

  useEffect(() => {
    if (!aviso) return
    const relogio = setTimeout(() => setAviso(''), 5000)
    return () => clearTimeout(relogio)
  }, [aviso])

  // ─── Entrar ────────────────────────────────────────────────────────────────

  const irPara = useCallback(async (alvo: string, eu: Quem) => {
    try {
      await vivo.current.entrar({ codigo: alvo, ...eu })
    } catch (erro) {
      setCheia(true)
      setAviso(frase(erro, textos))
      return
    }
    setCheia(false)
    const endereco = new URL(window.location.href)
    endereco.searchParams.set('sala', alvo)
    window.history.replaceState(window.history.state, '', endereco)
    const copia = lerCopia(alvo)
    if (copia) void vivo.current.abrir({ musica: copia, seIntacta: true }).catch(() => {})
  }, [textos])

  // Ao abrir, e também depois de uma queda: o componente volta do zero, sem sala.
  useEffect(() => {
    if (!live.$ready || codigo) return
    const eu = lerQuem()
    setQuem(eu)
    const pedida = new URLSearchParams(window.location.search).get('sala') ?? ''
    void irPara(CODIGO.test(pedida) ? pedida : novoCodigo(), eu)
  }, [live.$ready, codigo, irPara])

  const mudarQuem = useCallback(
    (novo: Quem) => {
      setQuem(novo)
      escrever('estudio-quem', novo)
      void tentar(vivo.current.apresentar(novo))
    },
    [tentar],
  )

  // ─── O que a tela mostra ───────────────────────────────────────────────────

  const [notasPendentes, esperarNotas] = usePendentes<Nota | null>()
  const [faixasPendentes, esperarFaixas] = usePendentes<Partial<Faixa>>()
  const [dadosPendentes, esperarDados] = usePendentes<Partial<Dados>>()

  const { notas: notasDoServidor, faixas: faixasDoServidor } = live.$state
  const notas = useMemo(() => {
    if (notasPendentes.size === 0) return notasDoServidor
    const todas = new Map(notasDoServidor.map((nota) => [nota.id, nota]))
    for (const [id, { valor }] of notasPendentes) {
      if (valor) todas.set(id, valor)
      else todas.delete(id)
    }
    return [...todas.values()]
  }, [notasDoServidor, notasPendentes])
  const faixas = useMemo(
    () =>
      faixasDoServidor.map((faixa) => ({ ...criarFaixa('piano'), ...faixa, ...faixasPendentes.get(faixa.id)?.valor })),
    [faixasDoServidor, faixasPendentes],
  )
  const dados = useMemo(
    (): Dados => ({ ...DADOS, ...estudio, ...dadosPendentes.get('dados')?.valor }),
    [estudio, dadosPendentes],
  )

  const atual = useAtual({ notas, faixas, dados })

  const musica = useCallback((): Musica => {
    const { nome, bpm, suingue, compassos, tom, escala } = atual.current.dados
    return { nome, bpm, suingue, compassos, tom, escala, faixas: atual.current.faixas, notas: atual.current.notas }
  }, [])

  const intacta = estudio?.intacta ?? true
  // biome-ignore lint/correctness/useExhaustiveDependencies: guarda a cópia quando a música muda
  useEffect(() => {
    if (!pronta || intacta) return
    const relogio = setTimeout(() => guardarCopia(codigo, musica()), 1200)
    return () => clearTimeout(relogio)
  }, [pronta, intacta, codigo, notas, faixas, dados, musica])

  // ─── Notas, com desfazer ───────────────────────────────────────────────────

  const feitos = useRef<Passo[]>([])
  const desfeitos = useRef<Passo[]>([])
  const [historico, setHistorico] = useState({ desfazer: false, refazer: false })
  const contar = useCallback(() => {
    setHistorico({ desfazer: feitos.current.length > 0, refazer: desfeitos.current.length > 0 })
  }, [])

  const aplicar = useCallback(
    ({ por, tirar }: Passo): Passo => {
      const antes = new Map(atual.current.notas.map((nota) => [nota.id, nota]))
      const voltam = [...tirar, ...por.map(({ id }) => id)].flatMap((id) => antes.get(id) ?? [])
      const saem = por.flatMap(({ id }) => (antes.has(id) ? [] : [id]))
      for (let i = 0; i < Math.max(1, por.length); i += LIMITES.porVez) {
        const parte = por.slice(i, i + LIMITES.porVez)
        const fora = i === 0 ? tirar : []
        const resposta = vivo.current.editar({ por: parte, tirar: fora })
        esperarNotas(
          [...fora.map((id) => [id, null] as const), ...parte.map((nota) => [nota.id, nota] as const)],
          resposta,
        )
        void tentar(resposta)
      }
      return { por: voltam, tirar: saem }
    },
    [esperarNotas, tentar],
  )
  const editar = useCallback(
    (por: Nota[], tirar: string[] = []) => {
      if (por.length === 0 && tirar.length === 0) return
      feitos.current = [...feitos.current, aplicar({ por, tirar })].slice(-80)
      desfeitos.current = []
      contar()
    },
    [aplicar, contar],
  )
  const desfazer = useCallback(() => {
    const passo = feitos.current.pop()
    if (passo) desfeitos.current.push(aplicar(passo))
    contar()
  }, [aplicar, contar])
  const refazer = useCallback(() => {
    const passo = desfeitos.current.pop()
    if (passo) feitos.current.push(aplicar(passo))
    contar()
  }, [aplicar, contar])
  const esquecerPassos = () => {
    feitos.current = []
    desfeitos.current = []
    contar()
  }

  // ─── O resto ───────────────────────────────────────────────────────────────

  const acoes = useMemo(
    () => ({
      ajustar(mudanca: Partial<Dados>) {
        const resposta = vivo.current.ajustar(mudanca)
        esperarDados([['dados', mudanca]], resposta)
        void tentar(resposta)
      },
      mudarFaixa(id: string, mudanca: Partial<Omit<Faixa, 'id'>>) {
        const resposta = vivo.current.mudarFaixa({ id, ...mudanca })
        esperarFaixas([[id, mudanca]], resposta)
        void tentar(resposta)
      },
      novaFaixa: (som: Som) => tentar(vivo.current.novaFaixa({ som })),
      tirarFaixa: (id: string) => void tentar(vivo.current.tirarFaixa({ id })),
      tocar: (de: number, contagem = false) => void tentar(vivo.current.tocar({ de, contagem })),
      parar: () => void tentar(vivo.current.parar()),
      repetir: (trecho: Trecho | null) => void tentar(vivo.current.repetir({ trecho })),
      olhar: (faixa: string) => void vivo.current.olhar({ faixa }).catch(() => {}),
      tocarNotas: (f: string, sons: [number, number][]) => void vivo.current.tocarNotas({ f, sons }).catch(() => {}),
      hora: () => vivo.current.hora(),
    }),
    [esperarDados, esperarFaixas, tentar],
  )

  const abrir = (nova: Musica) => {
    esquecerPassos()
    return tentar(vivo.current.abrir({ musica: nova }))
  }
  const exemplo = (nome: Exemplo) => {
    esquecerPassos()
    return tentar(vivo.current.exemplo({ nome }))
  }

  const sala = live.$room<EstudioRoom>(`estudio:${codigo}`)
  return {
    ...{ pronta, codigo, cheia, aviso, setAviso, quem, mudarQuem, pessoas: sala.presence, sala, live },
    ...{ notas, faixas, dados, musica, transporte: estudio?.transporte ?? PARADO, trecho: estudio?.trecho ?? null },
    ...{ editar, desfazer, refazer, historico, abrir, exemplo },
    ...acoes,
    novaSala: () => void irPara(novoCodigo(), quem),
    salaAberta: () => void irPara('aberta', quem),
  }
}
export type Sala = ReturnType<typeof useSala>

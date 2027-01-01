'use client'
// A sala: entra, mostra o que o servidor tem e manda as mudanças. A tela muda na hora, sem esperar a resposta.
import { type RefObject, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Live } from '@/core/client'
import { LiveEstudio } from '@server/live/LiveEstudio'
import type { EstudioRoom } from '@server/live/rooms/EstudioRoom'
import type { Exemplo } from '@shared/estudio/exemplos'
import {
  DADOS,
  type Dados,
  type Faixa,
  LIMITES,
  type Mudanca,
  type Musica,
  mudarMusica,
  type Som,
  type Transporte,
  type Trecho,
} from '@shared/estudio/musica'
import type { Novidade } from '@shared/estudio/novidade'
import { isLiveError } from '@fluxstack/live-client'
import { createT } from '../framework/translate'
import { liveErrorOf } from '../lib/live-errors'
import type { Textos } from './pecas'
import { useAtual } from './useAtual'
import { aceitar, emPartes, esquecer, faltou, mostrar, receber, recomecar, type Vista, vistaVazia } from './vista'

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
function escrever(chave: string, valor: unknown): boolean {
  try {
    localStorage.setItem(chave, JSON.stringify(valor))
    return true
  } catch {
    return false
  }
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
  const copias = [{ codigo, musica }, ...outras].slice(0, COPIAS)
  // Músicas grandes podem não caber todas: saem as mais velhas.
  while (copias.length > 0 && !escrever('estudio-copias', copias)) copias.pop()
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

/** O que desfaz (ou refaz) uma mudança já feita. */
interface Passo {
  volta: Mudanca
}

/** Há pedidos que o servidor só atende de tempos em tempos. */
const ESPERA_MS = 400
/** Se a novidade de uma mudança aceita não chega neste prazo, ela se perdeu. */
const PERDIDA_MS = 1500
const insistir = <T>(pedir: () => Promise<T>): Promise<T> =>
  pedir().catch(async (erro: unknown) => {
    if (!isLiveError(erro) || erro.code !== 'CALMA') throw erro
    await new Promise((pronto) => setTimeout(pronto, ESPERA_MS))
    return pedir()
  })

const RECUSAS = ['FORA', 'CODIGO', 'CHEIA', 'NOTAS', 'VAZIA', 'FAIXAS', 'CALMA'] as const

/** O servidor escreve as recusas dele em português; a tela as mostra no idioma dela, pelo código. */
function frase(erro: unknown, textos: Textos): string {
  const recusa = RECUSAS.find((codigo) => isLiveError(erro, codigo))
  if (!recusa) return liveErrorOf(erro, textos.lang)
  return createT(textos)(`erro_${recusa}`, { faixas: LIMITES.faixas })
}

export function useSala(textos: Textos) {
  const live = Live.use(LiveEstudio, { persistState: false })
  const vivo = useAtual(live)
  const { codigo, estudio } = live.$state

  const [aviso, setAviso] = useState('')
  const [cheia, setCheia] = useState(false)
  const [quem, setQuem] = useState<Quem>({ nome: '', cor: 1 })

  const tentar = useCallback(
    <T>(acao: Promise<T>): Promise<T | undefined> => {
      return acao.catch((erro: unknown) => {
        setAviso(frase(erro, textos))
        return undefined
      })
    },
    [textos],
  )

  useEffect(() => {
    if (!aviso) return
    const relogio = setTimeout(() => setAviso(''), 5000)
    return () => clearTimeout(relogio)
  }, [aviso])

  // ─── A música ──────────────────────────────────────────────────────────────

  const [tela, setTela] = useState(vistaVazia)
  /** Anda já, e não na próxima renderização: duas mudanças podem vir no mesmo instante. */
  const vista = useRef(tela)
  const ver = useCallback((nova: Vista) => {
    vista.current = nova
    setTela(nova)
  }, [])
  const { mostrada } = tela
  const pronta = live.$ready && codigo !== '' && estudio !== null && tela.v >= 0

  const feitos = useRef<Passo[]>([])
  const desfeitos = useRef<Passo[]>([])
  const [historico, setHistorico] = useState({ desfazer: false, refazer: false })
  const contar = useCallback(() => {
    setHistorico({ desfazer: feitos.current.length > 0, refazer: desfeitos.current.length > 0 })
  }, [])

  // ─── Entrar, e ouvir o que muda ────────────────────────────────────────────

  /** A entrada que vale. Resposta de uma sala de onde já se saiu não serve. */
  const entrada = useRef(0)
  const parar = useRef(() => {})
  const pedindo = useRef(false)

  const buscar = useCallback(async () => {
    if (pedindo.current) return
    pedindo.current = true
    const minha = entrada.current
    const tudo = await tentar(insistir(() => vivo.current.tudo()))
    pedindo.current = false
    if (minha !== entrada.current) return
    if (tudo) ver(recomecar(vista.current, tudo))
  }, [ver, tentar])

  const ouvir = useCallback(
    (novidade: Novidade) => {
      if (novidade.musica) {
        // É outra música: os passos eram da que saiu.
        feitos.current = []
        desfeitos.current = []
        contar()
      }
      ver(receber(vista.current, novidade))
      if (faltou(vista.current)) void buscar()
    },
    [ver, buscar, contar],
  )

  const irPara = useCallback(
    async (alvo: string, eu: Quem) => {
      const minha = ++entrada.current
      let nova = vistaVazia()
      let dentro = false
      // Ouve desde antes de entrar: uma novidade pode chegar antes da música.
      const largar = vivo.current.$room<EstudioRoom>(`estudio:${alvo}`).on('novidade', (novidade) => {
        if (dentro) ouvir(novidade)
        else nova = receber(nova, novidade)
      })
      try {
        const tudo = await insistir(() => vivo.current.entrar({ codigo: alvo, ...eu }))
        if (minha !== entrada.current) return largar()
        nova = recomecar(nova, tudo)
      } catch (erro) {
        largar()
        if (minha !== entrada.current) return
        setCheia(true)
        setAviso(frase(erro, textos))
        return
      }
      parar.current()
      parar.current = largar
      dentro = true
      pedindo.current = false
      feitos.current = []
      desfeitos.current = []
      contar()
      ver(nova)
      if (faltou(nova)) void buscar()
      setCheia(false)
      const endereco = new URL(window.location.href)
      endereco.searchParams.set('sala', alvo)
      window.history.replaceState(window.history.state, '', endereco)
      const copia = lerCopia(alvo)
      if (copia) void vivo.current.abrir({ musica: copia, seIntacta: true }).catch(() => {})
    },
    [ver, ouvir, buscar, contar, textos],
  )

  // Ao abrir, e também depois de uma queda: o componente volta do zero, sem sala.
  useEffect(() => {
    if (!live.$ready || codigo) return
    const eu = lerQuem()
    setQuem(eu)
    const pedida = new URLSearchParams(window.location.search).get('sala') ?? ''
    void irPara(CODIGO.test(pedida) ? pedida : novoCodigo(), eu)
  }, [live.$ready, codigo, irPara])
  useEffect(() => () => parar.current(), [])

  const mudarQuem = useCallback(
    (novo: Quem) => {
      setQuem(novo)
      escrever('estudio-quem', novo)
      void tentar(vivo.current.apresentar(novo))
    },
    [tentar],
  )

  // ─── O que a tela mostra ───────────────────────────────────────────────────

  const [dadosPendentes, esperarDados] = usePendentes<Partial<Dados>>()
  const dados = useMemo(
    (): Dados => ({
      ...{ ...DADOS, ...estudio, ...dadosPendentes.get('dados')?.valor },
      // Da música, e não do estado: o tamanho anda junto com os blocos.
      compassos: mostrada.compassos,
    }),
    [estudio, dadosPendentes, mostrada.compassos],
  )
  const atual = useAtual(dados)

  const musica = useCallback((): Musica => {
    const { nome, bpm, suingue, tom, escala } = atual.current
    return { ...vista.current.mostrada, nome, bpm, suingue, tom, escala }
  }, [])

  const intacta = estudio?.intacta ?? true
  // biome-ignore lint/correctness/useExhaustiveDependencies: guarda a cópia quando a música muda
  useEffect(() => {
    if (!pronta || intacta) return
    const relogio = setTimeout(() => guardarCopia(codigo, musica()), 1200)
    return () => clearTimeout(relogio)
  }, [pronta, intacta, codigo, mostrada, dados, musica])

  // ─── Mudar, com desfazer ───────────────────────────────────────────────────

  const ultimo = useRef(0)
  /**
   * Mostra já, e manda. A mudança em partes entra inteira, ou nada dela entra: se o servidor recusa uma, as que entraram
   * saem com `volta`. Devolve `false` se ele recusou.
   */
  const mandar = useCallback(
    async (
      mudar: (musica: Musica) => Musica,
      enviar: () => Promise<number>[],
      voltar: () => Promise<number>[] = () => [],
      para?: Musica,
    ): Promise<boolean> => {
      const minha = entrada.current
      const id = ++ultimo.current
      ver(mostrar(vista.current, id, mudar, para))
      const respostas = await Promise.allSettled(enviar())
      const recusada = respostas.find((resposta) => resposta.status === 'rejected')
      if (recusada) {
        setAviso(frase(recusada.reason, textos))
        if (respostas.some(({ status }) => status === 'fulfilled')) await Promise.allSettled(voltar())
      }
      if (minha !== entrada.current) return !recusada
      if (recusada) {
        ver(esquecer(vista.current, id))
        return false
      }
      const v = Math.max(...respostas.map((resposta) => (resposta.status === 'fulfilled' ? resposta.value : 0)))
      ver(aceitar(vista.current, id, v))
      if (vista.current.v < v)
        setTimeout(() => {
          if (minha === entrada.current && vista.current.v < v) void buscar()
        }, PERDIDA_MS)
      return true
    },
    [ver, buscar, textos],
  )

  /** Guarda em `passos` como voltar atrás. `false` se não mudou nada ou se não coube. */
  const aplicar = useCallback(
    (mudanca: Mudanca, passos: RefObject<Passo[]>): boolean => {
      const feita = mudarMusica(vista.current.mostrada, mudanca)
      if (!feita) setAviso(createT(textos)('erro_NOTAS'))
      if (!feita || Object.keys(feita.volta).length === 0) return false
      const passo = { volta: feita.volta }
      passos.current = [...passos.current, passo].slice(-80)
      const enviar = (qual: Mudanca) => () => emPartes(qual).map((parte) => vivo.current.editar(parte))
      const mudar = (musica: Musica) => mudarMusica(musica, mudanca)?.musica ?? musica
      void mandar(mudar, enviar(mudanca), enviar(feita.volta), feita.musica).then((entrou) => {
        if (entrou) return
        for (const lista of [feitos, desfeitos]) lista.current = lista.current.filter((outro) => outro !== passo)
        contar()
      })
      return true
    },
    [mandar, contar],
  )
  const editar = useCallback(
    (mudanca: Mudanca): boolean => {
      const mudou = aplicar(mudanca, feitos)
      if (mudou) desfeitos.current = []
      contar()
      return mudou
    },
    [aplicar, contar],
  )
  const voltar = useCallback(
    (de: RefObject<Passo[]>, para: RefObject<Passo[]>) => {
      // Passo que já não muda nada (outra pessoa tirou aquilo) não gasta a tecla.
      for (let passo = de.current.pop(); passo; passo = de.current.pop()) if (aplicar(passo.volta, para)) break
      contar()
    },
    [aplicar, contar],
  )
  const desfazer = useCallback(() => voltar(feitos, desfeitos), [voltar])
  const refazer = useCallback(() => voltar(desfeitos, feitos), [voltar])

  // ─── O resto ───────────────────────────────────────────────────────────────

  const acoes = useMemo(
    () => ({
      ajustar({ compassos, ...mudanca }: Partial<Dados>) {
        // O tamanho corta notas e blocos: vai como mudança, para se poder desfazer.
        if (compassos !== undefined) editar({ compassos })
        if (Object.keys(mudanca).length === 0) return
        const resposta = vivo.current.ajustar(mudanca)
        esperarDados([['dados', mudanca]], resposta)
        void tentar(resposta)
      },
      mudarFaixa(id: string, mudanca: Partial<Omit<Faixa, 'id'>>) {
        const mudar = (musica: Musica): Musica => ({
          ...musica,
          faixas: musica.faixas.map((faixa) => (faixa.id === id ? { ...faixa, ...mudanca } : faixa)),
        })
        void mandar(mudar, () => [vivo.current.mudarFaixa({ id, ...mudanca })])
      },
      novaFaixa: (som: Som) => tentar(vivo.current.novaFaixa({ som })),
      tirarFaixa: (id: string) => void tentar(vivo.current.tirarFaixa({ id })),
      tocar: (de: number, contagem = false) => void tentar(vivo.current.tocar({ de, contagem })),
      parar: () => void tentar(vivo.current.parar()),
      repetir: (trecho: Trecho | null) => void tentar(vivo.current.repetir({ trecho })),
      olhar: (faixa: string) => void vivo.current.olhar({ faixa }).catch(() => {}),
      tocarNotas: (f: string, sons: [number, number][]) => void vivo.current.tocarNotas({ f, sons }).catch(() => {}),
      hora: () => vivo.current.hora(),
      abrir: (nova: Musica) => tentar(vivo.current.abrir({ musica: nova })),
      exemplo: (nome: Exemplo) => tentar(vivo.current.exemplo({ nome })),
    }),
    [editar, mandar, esperarDados, tentar],
  )

  const sala = live.$room<EstudioRoom>(`estudio:${codigo}`)
  const { faixas, padroes, blocos, secoes, notas } = mostrada
  return {
    ...{ pronta, codigo, cheia, aviso, setAviso, quem, mudarQuem, pessoas: sala.presence, sala, live },
    ...{ faixas, padroes, blocos, secoes, notas, dados, musica },
    ...{ transporte: estudio?.transporte ?? PARADO, trecho: estudio?.trecho ?? null },
    ...{ editar, desfazer, refazer, historico },
    ...acoes,
    novaSala: () => void irPara(novoCodigo(), quem),
    salaAberta: () => void irPara('aberta', quem),
  }
}
export type Sala = ReturnType<typeof useSala>

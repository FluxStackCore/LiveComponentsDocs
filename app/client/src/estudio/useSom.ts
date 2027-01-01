'use client'
// O som e o tempo. Cada navegador toca sozinho: do servidor vem só a hora em que a música começou.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Toque } from '@server/live/rooms/EstudioRoom'
import {
  atraso,
  type Bloco,
  COMPASSO,
  corrido,
  DADOS,
  dobrar,
  ehKit,
  type Faixa,
  LIMITES,
  type Mudanca,
  type Musica,
  msPorTique,
  type Nota,
  novoId,
  type Padrao,
  partitura,
  TEMPO,
  type Transporte,
  type Trecho,
  type Som,
  SONS,
} from '@shared/estudio/musica'
import { clique } from './instrumentos'
import { abrirSom, Mesa } from './mesa'
import type { Soltar } from './pecasDeSom'
import type { Sala } from './useSala'
import { useAtual } from './useAtual'

/** De quanto em quanto tempo o navegador agenda as próximas notas, e quanto adiante. */
const PULSO_MS = 25
const ADIANTE_MS = 130
/** Em segundo plano o navegador só acorda a página uma vez por segundo. */
const ADIANTE_ESCONDIDA_MS = 1300
/** Nota de outra pessoa que nunca foi solta: a conexão dela caiu. */
const PRESA_MS = 9000
/** Menos que isto de diferença é a mesma passada: o menor trecho que se repete dura 300 ms. */
const MESMA_VEZ_MS = 100

/** O que se está gravando: `i` é o ponto da música, e `em` a hora do servidor em que a tecla desceu. */
interface Segurada {
  i: number
  em: number
  v: number
}

// ─── Gravar: do ponto da música para o padrão que está ali ───────────────────

/** Uma nota tocada na hora, com o lugar contado do começo da música. */
type Ouvida = Pick<Nota, 'i' | 'd' | 'n' | 'v'>
export interface Passada {
  trecho: Trecho | null
  /** Os blocos que nasceram nesta gravação. Só eles crescem com ela. */
  criados: ReadonlySet<string>
}

/**
 * Põe a nota no bloco que está sob ela. Sem nenhum ali, estica o que nasceu nesta passada ou cria outro: do tamanho do
 * trecho que se repete ou, sem trecho, do que foi tocado. `soam` diz onde cada pedaço dela caiu na música.
 */
export function gravarNota(musica: Musica, f: string, { i, d, n, v }: Ouvida, { trecho, criados }: Passada) {
  const padroes = new Map(musica.padroes.flatMap((padrao) => (padrao.f === f ? [[padrao.id, padrao]] : [])))
  const blocos = new Map(musica.blocos.flatMap((bloco) => (padroes.has(bloco.p) ? [[bloco.id, bloco]] : [])))
  const fim = i + d
  const limite = Math.min(trecho?.ate ?? Number.POSITIVE_INFINITY, musica.compassos * COMPASSO)
  const mudaram = { padroes: new Map<string, Padrao>(), blocos: new Map<string, Bloco>() }
  const notas: Nota[] = []
  const por = (padrao: Padrao, bloco: Bloco) => {
    for (const mapa of [padroes, mudaram.padroes]) mapa.set(padrao.id, padrao)
    for (const mapa of [blocos, mudaram.blocos]) mapa.set(bloco.id, bloco)
    return bloco
  }

  const blocoEm = (compasso: number): Bloco => {
    const todos = [...blocos.values()]
    const antes = todos.filter(({ em }) => em <= compasso)
    const perto = antes.reduce<Bloco | undefined>((a, b) => (a && a.em + a.c > b.em + b.c ? a : b), undefined)
    const vizinho = Math.min(musica.compassos, ...todos.flatMap(({ em }) => (em > compasso ? [em] : [])))
    const ate = Math.min(vizinho, Math.max(compasso + 1, Math.ceil(Math.min(fim, limite) / COMPASSO)))
    const padrao = perto && padroes.get(perto.p)
    if (perto && padrao && criados.has(perto.id) && perto.de === 0 && padrao.c === perto.c) {
      const c = Math.min(ate - perto.em, LIMITES.padrao)
      const soDele = todos.every(({ id, p }) => p !== padrao.id || id === perto.id)
      if (soDele && c > perto.c && perto.em + c > compasso) return por({ ...padrao, c }, { ...perto, c })
    }
    if (perto && perto.em + perto.c > compasso) return antes.findLast(({ em, c }) => em + c > compasso) ?? perto

    let [de, acaba] = [compasso, ate]
    const comeco = Math.floor((trecho?.de ?? Number.POSITIVE_INFINITY) / COMPASSO)
    if (trecho && comeco <= compasso) {
      de = Math.max(comeco, perto ? perto.em + perto.c : 0)
      de += Math.floor((compasso - de) / LIMITES.padrao) * LIMITES.padrao
      acaba = Math.max(acaba, Math.min(vizinho, Math.ceil(trecho.ate / COMPASSO)))
    }
    const c = Math.min(acaba - de, LIMITES.padrao)
    const p = novoId()
    return por({ id: p, f, nome: '', c }, { id: novoId(), p, em: de, c, de: 0 })
  }

  const soam: Pick<Nota, 'id' | 'i'>[] = []
  for (let onde = i; onde < fim; ) {
    const compasso = Math.floor(onde / COMPASSO)
    const bloco = blocoEm(compasso)
    const c = padroes.get(bloco.p)?.c ?? 1
    const dentro = ((bloco.de + compasso - bloco.em) % c) * COMPASSO + (onde % COMPASSO)
    const acaba = (bloco.em + bloco.c) * COMPASSO
    const dura = Math.min(fim - onde, acaba - onde, c * COMPASSO - dentro)
    // A mesma nota no mesmo ponto troca a que estava: num bloco que se repete, cada volta empilharia mais uma.
    const igual = musica.notas.find((nota) => nota.p === bloco.p && nota.i === dentro && nota.n === n)
    const id = igual?.id ?? novoId()
    notas.push({ id, p: bloco.p, i: dentro, d: dura, n, v })
    soam.push({ id, i: onde })
    onde += dura
    // Menos de um tempo além do bloco é o dedo que demorou a sair.
    if (onde !== acaba || onde >= limite || fim - onde < TEMPO) break
  }
  const mudanca: Mudanca = { notas: { por: notas } }
  if (mudaram.padroes.size > 0) mudanca.padroes = { por: [...mudaram.padroes.values()] }
  if (mudaram.blocos.size > 0) mudanca.blocos = { por: [...mudaram.blocos.values()] }
  return { mudanca, soam, criados: [...mudaram.blocos.keys()] }
}

// ─── O som ───────────────────────────────────────────────────────────────────

export function useSom(
  sala: Sala,
  solos: ReadonlySet<string>,
  { metronomo, quantiza }: { metronomo: boolean; quantiza: number },
) {
  const mesa = useRef<Mesa>(undefined)
  const [ligado, setLigado] = useState(false)
  const [gravando, setGravando] = useState(false)
  /** Tocar por conta própria, sem mexer no que o grupo ouve. */
  const [sozinho, setSozinho] = useState<Transporte | null>(null)
  const [acesas, setAcesas] = useState<ReadonlyMap<string, number>>(new Map())
  const desvio = useRef(0)

  const transporte = sozinho ?? sala.transporte
  const { padroes, blocos, notas, faixas, dados, trecho } = sala
  const { compassos } = dados
  const pauta = useMemo(
    () => partitura({ ...DADOS, compassos, padroes, blocos, notas, faixas: [], secoes: [] }),
    [compassos, padroes, blocos, notas],
  )
  const volta = useMemo(() => trecho ?? { de: 0, ate: compassos * COMPASSO }, [trecho, compassos])
  const agora = useAtual({ transporte, pauta, faixas, dados, volta, trecho, metronomo, quantiza, gravando, solos })
  const acoes = useAtual(sala)

  const horaDoServidor = useCallback(() => Date.now() + desvio.current, [])

  // ─── Ligar o som: o navegador só deixa depois de um clique ou uma tecla ────

  const ligar = useCallback(() => {
    let atual = mesa.current
    if (!atual) {
      atual = new Mesa(new AudioContext({ latencyHint: 'interactive' }), { aoVivo: true })
      mesa.current = atual
      atual.ajustar(agora.current.faixas, agora.current.dados.bpm, agora.current.solos)
    }
    const { ctx } = atual
    if (ctx instanceof AudioContext && ctx.state !== 'running') void ctx.resume().then(() => setLigado(true))
    else setLigado(true)
    return atual
  }, [])
  useEffect(() => {
    const acordar = () => void ligar()
    window.addEventListener('pointerdown', acordar, { capture: true })
    window.addEventListener('keydown', acordar, { capture: true })
    return () => {
      window.removeEventListener('pointerdown', acordar, { capture: true })
      window.removeEventListener('keydown', acordar, { capture: true })
    }
  }, [ligar])
  useEffect(
    () => () => {
      const ctx = mesa.current?.ctx
      mesa.current = undefined
      if (ctx instanceof AudioContext) void ctx.close()
    },
    [],
  )
  useEffect(() => mesa.current?.ajustar(faixas, dados.bpm, solos), [faixas, dados.bpm, solos])

  // ─── As gravações dos instrumentos ─────────────────────────────────────────

  const [abertos, setAbertos] = useState<ReadonlySet<Som>>(new Set())
  const usados = SONS.flatMap(({ id }) => (faixas.some(({ som }) => som === id) ? [id] : [])).join()
  useEffect(() => {
    for (const { id } of SONS)
      if (usados.split(',').includes(id))
        // Se falhar, também deixa de esperar: aquele instrumento fica com o som feito na hora.
        void abrirSom(id)
          .catch(() => {})
          .then(() => setAbertos((antes) => (antes.has(id) ? antes : new Set([...antes, id]))))
  }, [usados])
  /** Os que ainda estão vindo. Até lá eles tocam com o som feito na hora. */
  const carregando = useMemo(
    (): ReadonlySet<Som> => new Set(faixas.flatMap(({ som }) => (abertos.has(som) ? [] : [som]))),
    [faixas, abertos],
  )

  // ─── O relógio do servidor ─────────────────────────────────────────────────

  const { pronta } = sala
  useEffect(() => {
    if (!pronta) return
    let vale = true
    async function acertar() {
      let menor = Number.POSITIVE_INFINITY
      for (let i = 0; i < 6 && vale; i++) {
        const saiu = performance.now()
        const hora = await acoes.current.hora().catch(() => null)
        const levou = performance.now() - saiu
        // A resposta mais rápida é a que menos erra.
        if (hora !== null && levou < menor) {
          menor = levou
          desvio.current = hora + levou / 2 - Date.now()
        }
      }
    }
    void acertar()
    const relogio = setInterval(() => void acertar(), 60_000)
    return () => {
      vale = false
      clearInterval(relogio)
    }
  }, [pronta])

  /** O ponto da música agora, em tiques. Negativo durante a contagem. */
  const posicao = useCallback(
    (quando?: number) => {
      const { transporte, dados, volta } = agora.current
      if (!transporte.tocando) return transporte.de
      const tique = corrido(transporte, dados.bpm, quando ?? horaDoServidor())
      return tique < transporte.de ? tique - transporte.de : dobrar(tique, volta)
    },
    [horaDoServidor],
  )

  // ─── Agendar as notas ──────────────────────────────────────────────────────

  /** As notas que a pessoa acabou de gravar já soaram: a hora em que cada uma não deve soar de novo. */
  const recentes = useRef(new Map<string, number>())
  const criados = useRef(new Set<string>())
  const agendadas = useRef(new Set<Soltar>())

  const calar = useCallback(() => {
    const t = mesa.current?.ctx.currentTime ?? 0
    for (const soltar of agendadas.current) soltar(t)
    agendadas.current.clear()
  }, [])

  const { tocando } = transporte
  useEffect(() => {
    if (!tocando || !ligado) return
    let ate = horaDoServidor()
    const relogio = setInterval(() => {
      const som = mesa.current
      if (som?.ctx.state !== 'running') return
      const { transporte, pauta, faixas, dados, volta, metronomo, gravando } = agora.current
      const ja = horaDoServidor()
      const limite = ja + (document.hidden ? ADIANTE_ESCONDIDA_MS : ADIANTE_MS)
      // Depois de uma pausa longa (o computador dormiu), segue de agora em vez de tocar tudo o que passou.
      const de = corrido(transporte, dados.bpm, Math.max(ate, ja - 60))
      const fim = corrido(transporte, dados.bpm, limite)
      ate = limite
      const naHora = (tique: number) => transporte.inicio + (tique - transporte.de) * msPorTique(dados.bpm)
      const noSom = (tique: number) => som.ctx.currentTime + Math.max(0, (naHora(tique) - ja) / 1000)
      const porId = new Map(faixas.map((faixa) => [faixa.id, faixa]))

      // O trecho pode dar a volta dentro da mesma janela: uma parte de cada vez.
      for (let parte = Math.max(de, transporte.de); parte < fim; ) {
        const ponto = dobrar(parte, volta)
        const passo = Math.min(fim - parte, ponto < volta.ate ? volta.ate - ponto : fim - parte)
        if (passo <= 0) break
        for (const { f, nota, i, d, n, v } of pauta.entre(ponto, ponto + passo)) {
          const faixa = porId.get(f)
          if (!faixa || faixa.mudo) continue
          // A mesma nota soa em vários pontos da música e em cada volta: só se cala a vez em que ela foi gravada.
          const gravada = recentes.current.get(nota)
          if (gravada !== undefined && Math.abs(naHora(parte + (i - ponto)) - gravada) < MESMA_VEZ_MS) continue
          const t = noSom(parte + (i - ponto) + atraso(i, dados.suingue))
          const soltar = som.tocar(faixa, n, v, t)
          const acaba = t + (d * msPorTique(dados.bpm)) / 1000
          if (ehKit(faixa.som)) continue
          // Solta perto da hora, para o "parar" alcançar também a nota longa.
          agendadas.current.add(soltar)
          setTimeout(
            () => {
              if (agendadas.current.delete(soltar)) soltar(acaba)
            },
            Math.max(0, (acaba - som.ctx.currentTime) * 1000 - 60),
          )
        }
        parte += passo
      }
      if (metronomo || gravando) {
        for (let tempo = Math.ceil(de / TEMPO) * TEMPO; tempo < fim; tempo += TEMPO) {
          if (tempo < transporte.de - COMPASSO) continue
          clique(som.ctx, som.saida, noSom(tempo), tempo % COMPASSO === 0)
        }
      }
      for (const [id, hora] of recentes.current) if (hora < ja - 1000) recentes.current.delete(id)
    }, PULSO_MS)
    return () => {
      clearInterval(relogio)
      calar()
    }
  }, [tocando, ligado, horaDoServidor, calar])

  // ─── Tocar num teclado ─────────────────────────────────────────────────────

  const seguradas = useRef(new Map<string, { soltar: Soltar; grava: Segurada | null; faixa: Faixa }>())
  const saindo = useRef<{ f: string; sons: [number, number][] }>(undefined)

  /** Junta num envio só o que foi tocado no mesmo instante: um acorde é uma mensagem. */
  const mandar = useCallback((f: string, n: number, v: number) => {
    if (saindo.current && saindo.current.f === f) {
      saindo.current.sons.push([n, v])
      return
    }
    const pacote = { f, sons: [[n, v]] as [number, number][] }
    saindo.current = pacote
    setTimeout(() => {
      if (saindo.current === pacote) saindo.current = undefined
      acoes.current.tocarNotas(pacote.f, pacote.sons)
    }, 12)
  }, [])

  const acender = useCallback((chave: string, cor: number | null) => {
    setAcesas((antes) => {
      const depois = new Map(antes)
      if (cor === null) depois.delete(chave)
      else depois.set(chave, cor)
      return depois
    })
  }, [])

  const apertar = useCallback(
    (faixa: Faixa, n: number, v: number) => {
      const som = ligar()
      const chave = `${faixa.id}-${n}`
      if (seguradas.current.has(chave)) return
      const soltar = som.tocar(faixa, n, v, som.ctx.currentTime)
      const { gravando, transporte, quantiza } = agora.current
      let grava: Segurada | null = null
      if (gravando && transporte.tocando) {
        // A pessoa toca junto com o que ouve, e o que ela ouve sai um pouco depois.
        const demora = som.ctx instanceof AudioContext ? (som.ctx.outputLatency || som.ctx.baseLatency || 0) * 1000 : 0
        const em = horaDoServidor() - demora
        const ponto = posicao(em)
        // Um tiquinho antes do fim da contagem já é o primeiro tempo.
        if (ponto >= 0 || ponto > -Math.max(12, quantiza))
          grava = ponto < 0 ? { i: transporte.de, em: transporte.inicio, v } : { i: ponto, em, v }
      }
      seguradas.current.set(chave, { soltar, grava, faixa })
      acender(chave, acoes.current.quem.cor)
      mandar(faixa.id, n, v)
    },
    [ligar, posicao, horaDoServidor, acender, mandar],
  )

  const soltar = useCallback(
    (faixaId: string, n: number) => {
      const chave = `${faixaId}-${n}`
      const segurada = seguradas.current.get(chave)
      if (!segurada) return
      seguradas.current.delete(chave)
      segurada.soltar(mesa.current?.ctx.currentTime ?? 0)
      acender(chave, null)
      mandar(faixaId, n, 0)
      const { grava, faixa } = segurada
      if (!grava) return
      const { quantiza, dados, volta, trecho } = agora.current
      const q = Math.max(1, quantiza)
      const durou = (horaDoServidor() - grava.em) / msPorTique(dados.bpm)
      let i = Math.round(grava.i / q) * q
      const soou = grava.em + (i - grava.i) * msPorTique(dados.bpm)
      if (i >= volta.ate) i = volta.de
      const fim = dados.compassos * COMPASSO
      const d = ehKit(faixa.som)
        ? Math.min(12, fim - i)
        : Math.min(fim - i, Math.max(q === 1 ? 6 : q, Math.round(durou / q) * q))
      const ouvida = { i, d, n, v: grava.v }
      const gravada = gravarNota(acoes.current.musica(), faixaId, ouvida, { trecho, criados: criados.current })
      if (!acoes.current.editar(gravada.mudanca)) return
      for (const id of gravada.criados) criados.current.add(id)
      for (const { id, i: onde } of gravada.soam) recentes.current.set(id, soou + (onde - i) * msPorTique(dados.bpm))
    },
    [acender, mandar, horaDoServidor],
  )
  const soltarTudo = useCallback(() => {
    for (const chave of [...seguradas.current.keys()]) {
      const corte = chave.lastIndexOf('-')
      soltar(chave.slice(0, corte), Number(chave.slice(corte + 1)))
    }
  }, [soltar])
  useEffect(() => {
    window.addEventListener('blur', soltarTudo)
    return () => window.removeEventListener('blur', soltarTudo)
  }, [soltarTudo])

  /** Uma nota curta, para ouvir o que se está desenhando. */
  const provar = useCallback(
    (faixa: Faixa, n: number, v = 100) => {
      const som = ligar()
      som.tocar(faixa, n, v, som.ctx.currentTime)(som.ctx.currentTime + 0.18)
    },
    [ligar],
  )

  // ─── O que os outros tocam ─────────────────────────────────────────────────

  const { codigo } = sala
  // biome-ignore lint/correctness/useExhaustiveDependencies: escuta de novo quando troca de sala
  useEffect(() => {
    if (!pronta) return
    const deles = new Map<string, { soltar: Soltar; presa: ReturnType<typeof setTimeout> }>()
    const largar = (chave: string, tecla: string) => {
      const nota = deles.get(chave)
      if (!nota) return
      clearTimeout(nota.presa)
      deles.delete(chave)
      nota.soltar(mesa.current?.ctx.currentTime ?? 0)
      acender(tecla, null)
    }
    const parar = acoes.current.sala.on('toque', ({ quem, cor, f, sons }: Toque) => {
      const som = mesa.current
      const faixa = agora.current.faixas.find(({ id }) => id === f)
      if (!faixa) return
      for (const [n, v] of sons) {
        const chave = `${quem}-${f}-${n}`
        const tecla = `${f}-${n}`
        largar(chave, tecla)
        if (v === 0) continue
        acender(tecla, cor)
        const soltar = som?.ctx.state === 'running' ? som.tocar(faixa, n, v, som.ctx.currentTime) : () => {}
        deles.set(chave, { soltar, presa: setTimeout(() => largar(chave, tecla), PRESA_MS) })
      }
    })
    return () => {
      parar()
      for (const { presa } of deles.values()) clearTimeout(presa)
    }
  }, [pronta, codigo, acender])

  // ─── Botões ────────────────────────────────────────────────────────────────

  const tocar = useCallback(
    (de?: number, contagem = false) => {
      ligar()
      const { transporte, volta } = agora.current
      const pedido = de ?? transporte.de
      const ponto = de === undefined && (pedido < volta.de || pedido >= volta.ate) ? volta.de : pedido
      if (sozinho)
        setSozinho({
          tocando: true,
          inicio: horaDoServidor() + 60 + (contagem ? COMPASSO * msPorTique(agora.current.dados.bpm) : 0),
          de: ponto,
        })
      else acoes.current.tocar(ponto, contagem)
    },
    [ligar, sozinho, horaDoServidor],
  )
  const parar = useCallback(() => {
    setGravando(false)
    const { transporte } = agora.current
    const parado: Transporte = {
      tocando: false,
      inicio: 0,
      de: transporte.tocando ? Math.max(0, Math.floor(posicao())) : 0,
    }
    if (sozinho) setSozinho(parado)
    else acoes.current.parar()
  }, [sozinho, posicao])
  const gravar = useCallback(() => {
    if (agora.current.gravando) return setGravando(false)
    criados.current.clear()
    setGravando(true)
    if (!agora.current.transporte.tocando) tocar(undefined, true)
  }, [tocar])
  const separar = (separado: boolean) => {
    if (!separado) setSozinho(null)
    else setSozinho({ tocando: false, inicio: 0, de: 0 })
  }

  // ─── Desenhar junto com o som ──────────────────────────────────────────────

  const quadros = useRef(new Set<(ponto: number, mesa: Mesa | undefined) => void>())
  const aoQuadro = useCallback((desenhar: (ponto: number, mesa: Mesa | undefined) => void) => {
    quadros.current.add(desenhar)
    return () => void quadros.current.delete(desenhar)
  }, [])
  useEffect(() => {
    let quadro = requestAnimationFrame(function desenhar() {
      const ponto = posicao()
      for (const um of quadros.current) um(ponto, mesa.current)
      quadro = requestAnimationFrame(desenhar)
    })
    return () => cancelAnimationFrame(quadro)
  }, [posicao])

  return {
    ...{ ligado, tocando, gravando, sozinho: sozinho !== null, separar, tocar, parar, gravar },
    ...{ apertar, soltar, soltarTudo, provar, acesas, aoQuadro, posicao, carregando },
  }
}
export type SomDoEstudio = ReturnType<typeof useSom>

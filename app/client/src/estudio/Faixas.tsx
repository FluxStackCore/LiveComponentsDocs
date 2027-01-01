'use client'
// A linha do tempo: uma faixa por instrumento, e em cada uma os blocos que tocam os padrões dela.
import {
  type KeyboardEvent as TeclaReact,
  memo,
  type PointerEvent,
  type RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { esticar, mover, duplicarSecao, inserirCompassos, tirarCompassos, trechoDaSecao } from '@shared/estudio/arranjo'
import {
  type Bloco,
  COMPASSO,
  LIMITES,
  msPorTique,
  mudarMusica,
  type Musica,
  type Nota,
  novoId,
  type Padrao,
  type Secao,
} from '@shared/estudio/musica'
import { Cabeca, NovaFaixa } from './Canal'
import { BotaoDesenho, Campo, Desenho as Figura, Menu, type Traduzir } from './pecas'
import type { Arranjo } from './useArranjo'
import { useAtual } from './useAtual'
import type { Sala } from './useSala'
import type { SomDoEstudio } from './useSom'

/** Em que parte da tela a pessoa mexeu por último: é dela que são o Delete e o Ctrl+C. */
export type Zona = 'blocos' | 'notas'

/** Largura de um compasso, em pixels. */
const LARGURA = { min: 2, max: 320, confortavel: 14 }
/** Compassos vazios depois do fim, para onde a música pode crescer. */
const FOLGA = 4
/** A esta distância da ponta do bloco, arrastar estica. */
const PONTA = 8
const BEIRA = 36
const limitar = (valor: number, min: number, max: number) => Math.max(min, Math.min(max, valor))
const parte = (de: number, todo: number) => `${(de / todo) * 100}%`
/**
 * O lugar de algo na linha do tempo, em porcentagem da maior música possível. Assim, aproximar muda a largura de uma
 * caixa só, e o navegador não refaz a conta de cada um dos blocos.
 */
const noTempo = (em: number, c?: number) => ({
  left: parte(em, LIMITES.compassos),
  ...(c === undefined ? {} : { width: parte(c, LIMITES.compassos) }),
})

// ─── A miniatura das notas ───────────────────────────────────────────────────

/** O desenho de um padrão: as notas fracas num traço, e as fortes em outro. */
interface Desenho {
  notas: readonly Nota[]
  c: number
  altura: number
  fracas: string
  fortes: string
}
type Desenhos = ReadonlyMap<string, Desenho>
const VAZIA: Nota[] = []

function desenhar(notas: readonly Nota[], c: number): Desenho {
  let [agudo, grave] = [0, 127]
  for (const { n } of notas) [agudo, grave] = [Math.max(agudo, n), Math.min(grave, n)]
  const altura = Math.max(8, agudo - grave + 1)
  const topo = agudo + (altura - (agudo - grave + 1)) / 2 + 0.1
  let [fracas, fortes] = ['', '']
  for (const { i, d, n, v } of notas) {
    const largura = Math.max(5, d - 2)
    const traco = `M${i} ${(topo - n).toFixed(1)}h${largura}v.8h-${largura}z`
    if (v < 75) fracas += traco
    else fortes += traco
  }
  return { notas, c, altura, fracas, fortes }
}

/** As notas do bloco em miniatura, com o padrão repetido quantas vezes couber. Um traço por volta: máscara ou imagem pesam. */
function Miniatura({ desenho: { altura, fracas, fortes }, bloco: { c, de }, tamanho }: PropsDaMiniatura) {
  return (
    <svg
      viewBox={`${de * COMPASSO} 0 ${c * COMPASSO} ${altura}`}
      preserveAspectRatio="none"
      aria-hidden="true"
      className="est-miniatura"
    >
      {Array.from({ length: Math.ceil((de + c) / tamanho) }, (_, volta) => (
        <g key={volta} transform={volta > 0 ? `translate(${volta * tamanho * COMPASSO})` : undefined}>
          {fracas && <path d={fracas} opacity="0.6" />}
          {fortes && <path d={fortes} />}
        </g>
      ))}
    </svg>
  )
}
interface PropsDaMiniatura {
  desenho: Desenho
  bloco: Bloco
  tamanho: number
}

let guardados: Desenhos = new Map()
/** Só se refaz o desenho do padrão em que alguma nota mudou. */
function desenharTodos({ padroes, notas }: Pick<Musica, 'padroes' | 'notas'>): Desenhos {
  const porPadrao = Map.groupBy(notas, ({ p }) => p)
  const ultimos = guardados
  guardados = new Map(
    padroes.map(({ id, c }) => {
      const delas = porPadrao.get(id) ?? VAZIA
      const antes = ultimos.get(id)
      if (antes?.c === c && antes.notas.length === delas.length && delas.every((nota, k) => nota === antes.notas[k]))
        return [id, antes]
      return [id, desenhar(delas, c)]
    }),
  )
  return guardados
}

// ─── Os blocos ───────────────────────────────────────────────────────────────

const PecaDeBloco = memo(function PecaDeBloco({
  bloco,
  desenho,
  tamanho,
  nome,
  tom,
  faixa,
  marcado,
  aberto,
  irmao,
  janela,
  quantos,
  t,
}: {
  bloco: Bloco
  desenho: Desenho | undefined
  /** O tamanho do padrão dele. */
  tamanho: number
  nome: string
  tom: number
  faixa: string
  marcado: boolean
  /** É o que o editor mostra. */
  aberto: boolean
  /** Toca o mesmo padrão que o aberto. */
  irmao: boolean
  /** O compasso do padrão que o editor mostra, ou -1. */
  janela: number
  quantos: number
  t: Traduzir
}) {
  const { id, em, c, de } = bloco
  const repete = de + c > tamanho
  const volta = tamanho - de
  const onde = (janela - de + tamanho) % tamanho
  return (
    <button
      type="button"
      tabIndex={-1}
      id={`est-bloco-${id}`}
      className="est-bloco"
      data-bloco={id}
      data-tom={tom}
      data-aberto={aberto || undefined}
      data-irmao={irmao || undefined}
      aria-pressed={marcado}
      aria-label={`${t('blocoSobre', { nome, faixa, de: em + 1, ate: em + c })}${repete ? ` ${t('blocoRepete', { count: tamanho })}` : ''}`}
      style={noTempo(em, c)}
    >
      <span>{nome}</span>
      {desenho && <Miniatura {...{ desenho, bloco, tamanho }} />}
      {repete && (
        <i
          className="est-voltas"
          style={{ left: parte(volta, c), backgroundSize: `${parte(tamanho, c - volta)} 100%` }}
        />
      )}
      {janela >= 0 && onde < c && (
        <i className="est-janela" style={{ left: parte(onde, c), width: parte(quantos, c) }} />
      )}
    </button>
  )
})

interface PropsDaPista {
  id: string
  nome: string
  cor: number
  muda: boolean
  blocos: Bloco[]
  porPadrao: ReadonlyMap<string, Padrao>
  nomes: ReadonlyMap<string, string>
  desenhos: Desenhos
  marcados: ReadonlySet<string>
  /** O bloco que o editor mostra, e o padrão dele, se são desta faixa. */
  aberto: string
  padrao: string
  /** O pedaço do padrão que o editor mostra. Zero compassos: ele mostra tudo. */
  janela: number
  quantos: number
  t: Traduzir
}

const Pista = memo(
  function Pista({
    nome,
    cor,
    muda,
    blocos,
    porPadrao,
    nomes,
    desenhos,
    marcados,
    aberto,
    padrao,
    ...resto
  }: PropsDaPista) {
    const { id, janela, quantos, t } = resto
    const padroes = [...porPadrao.values()].filter(({ f }) => f === id)
    const tons = new Map(padroes.map((um, lugar) => [um.id, lugar % 4]))
    return (
      <div className="est-pista" role="group" aria-label={nome} data-cor={cor} data-muda={muda || undefined}>
        {blocos.map((bloco) => (
          <PecaDeBloco
            key={bloco.id}
            {...{ bloco, t }}
            faixa={nome}
            desenho={desenhos.get(bloco.p)}
            tamanho={porPadrao.get(bloco.p)?.c ?? 1}
            nome={nomes.get(bloco.p) ?? ''}
            tom={tons.get(bloco.p) ?? 0}
            marcado={marcados.has(bloco.id)}
            aberto={bloco.id === aberto}
            irmao={bloco.p === padrao}
            janela={bloco.id === aberto && quantos > 0 ? janela : -1}
            quantos={bloco.id === aberto ? quantos : 0}
          />
        ))}
      </div>
    )
  },
  (antes, depois) =>
    (Object.keys(depois) as (keyof PropsDaPista)[]).every((prop) =>
      prop === 'blocos'
        ? antes.blocos.length === depois.blocos.length && antes.blocos.every((b, k) => b === depois.blocos[k])
        : Object.is(antes[prop], depois[prop]),
    ),
)

// ─── Gestos ──────────────────────────────────────────────────────────────────

type Gesto =
  | { tipo: 'move'; id: string; ids: string[]; x: number; linha: number; compassos: number; faixas: number }
  | { tipo: 'estica'; id: string; ponta: 'inicio' | 'fim'; x: number; compassos: number }
  | { tipo: 'laco'; x: number; y: number; antes: ReadonlySet<string>; ids: ReadonlySet<string>; mudou: boolean }

const mudancaDo = (musica: Musica, gesto: Exclude<Gesto, { tipo: 'laco' }>) =>
  gesto.tipo === 'move' ? mover(musica, gesto.ids, gesto) : esticar(musica, gesto.id, gesto.ponta, gesto.compassos)

const SETAS: Partial<Record<string, readonly [compassos: number, faixas: number]>> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
}

export function Faixas({
  sala,
  som,
  t,
  arranjo,
  solos,
  alternarSolo,
  zona,
}: {
  sala: Sala
  som: SomDoEstudio
  t: Traduzir
  arranjo: Arranjo
  solos: ReadonlySet<string>
  alternarSolo: (id: string) => void
  zona: RefObject<Zona>
}) {
  const { faixas, dados, trecho, pessoas } = sala
  const { musica, nomes, faixa, bloco, padrao, secao, lugar, janela } = arranjo
  const { aoQuadro, tocando, carregando } = som

  const rolo = useRef<HTMLElement>(null)
  const pistas = useRef<HTMLDivElement>(null)
  const agulha = useRef<HTMLDivElement>(null)
  const ponteiro = useRef<HTMLElement>(null)
  const quadro = useRef<HTMLElement>(null)
  const medidores = useRef(new Map<string, HTMLElement>())
  const [varios, setVarios] = useState(false)
  const [gesto, setGesto] = useState<Gesto | null>(null)

  // ─── O que aparece: enquanto arrasta, a música já como vai ficar ───────────

  const previsao = useMemo(() => {
    if (!gesto || gesto.tipo === 'laco') return null
    const mudanca = mudancaDo(musica, gesto)
    // Sem notas a mudar, não há por que conferir milhares delas a cada passo.
    const feita = mudarMusica(mudanca.notas ? musica : { ...musica, notas: VAZIA }, mudanca)
    return feita && { ...feita.musica, notas: mudanca.notas ? feita.musica.notas : musica.notas }
  }, [musica, gesto])
  const vista = previsao ?? musica
  const porPadrao = useMemo(() => new Map(vista.padroes.map((um) => [um.id, um])), [vista.padroes])
  const porFaixa = useMemo(
    () => Map.groupBy(vista.blocos, ({ p }) => porPadrao.get(p)?.f ?? ''),
    [vista.blocos, porPadrao],
  )
  const desenhos = useMemo(
    () => desenharTodos({ padroes: vista.padroes, notas: vista.notas }),
    [vista.padroes, vista.notas],
  )
  const marcados = gesto?.tipo === 'laco' ? gesto.ids : arranjo.marcados
  const { compassos } = vista

  // ─── Aproximar e rolar ─────────────────────────────────────────────────────

  const [visivel, setVisivel] = useState(0)
  const [zoom, setZoom] = useState<number | null>(null)
  const inteira = limitar(visivel / (dados.compassos + 1), LARGURA.min, LARGURA.max)
  const largura = zoom ?? Math.max(LARGURA.confortavel, inteira)
  const total = Math.min(LIMITES.compassos, Math.max(compassos + FOLGA, Math.ceil(visivel / largura)))
  const inteiro = LIMITES.compassos * largura
  const aCada = [1, 2, 4, 8, 16, 32, 64].find((cada) => cada * largura >= 26) ?? 64

  useLayoutEffect(() => {
    const caixa = rolo.current
    if (!caixa) return
    const medir = () =>
      setVisivel(caixa.clientWidth - (caixa.querySelector<HTMLElement>('.est-canto')?.offsetWidth ?? 0))
    medir()
    const observador = new ResizeObserver(medir)
    observador.observe(caixa)
    return () => observador.disconnect()
  }, [])

  const rolagem = useRef({ x: 0, pedida: -1, longe: false })
  const rolarPara = useCallback((x: number) => {
    if (!rolo.current) return
    rolo.current.scrollLeft = x
    rolagem.current.x = rolo.current.scrollLeft
    rolagem.current.pedida = rolagem.current.x
  }, [])
  /** O ponto que fica parado na tela enquanto a linha do tempo estica. */
  const ancora = useRef<{ compasso: number; x: number }>(undefined)
  const aproximar = (vezes: number, x = visivel / 2) => {
    ancora.current = { compasso: (rolagem.current.x + x) / largura, x }
    setZoom(limitar(largura * vezes, LARGURA.min, LARGURA.max))
  }
  useLayoutEffect(() => {
    if (ancora.current) rolarPara(ancora.current.compasso * largura - ancora.current.x)
    ancora.current = undefined
  }, [largura, rolarPara])

  // ─── A agulha ──────────────────────────────────────────────────────────────

  // Quem a leva é o navegador, numa animação do tamanho da maior música: mudar o lugar dela a cada quadro faria a tela
  // inteira ser remontada, e com centenas de blocos isso pesa.
  const andares = useRef<Animation[]>([])
  const { bpm } = dados
  useLayoutEffect(() => {
    const quadros = [{ transform: 'translateX(0)' }, { transform: `translateX(${inteiro}px)` }]
    const duration = LIMITES.compassos * COMPASSO * msPorTique(bpm)
    andares.current = [agulha.current, ponteiro.current].flatMap(
      (um) => um?.animate(quadros, { duration, fill: 'both' }) ?? [],
    )
    for (const um of andares.current) um.pause()
    return () => {
      for (const um of andares.current) um.cancel()
    }
  }, [inteiro, bpm])

  const agora = useAtual({ bpm, largura, visivel, tocando, gesto, musica, arranjo, varios, aproximar, total })
  // biome-ignore lint/correctness/useExhaustiveDependencies: tocar de novo, ou de outro ponto, volta a seguir a agulha
  useEffect(() => {
    rolagem.current.longe = false
  }, [sala.transporte, som.sozinho])
  useEffect(() => {
    const niveis = new Map<string, string>()
    let vez = false
    return aoQuadro((ponto, mesa) => {
      const { bpm, largura, visivel, tocando, gesto } = agora.current
      const x = (Math.max(0, ponto) / COMPASSO) * largura
      for (const um of andares.current) acertar(um, Math.max(0, ponto) * msPorTique(bpm), tocando && ponto >= 0)
      const dentro = x >= rolagem.current.x && x < rolagem.current.x + visivel - 4
      if (dentro) rolagem.current.longe = false
      else if (tocando && ponto >= 0 && !gesto && !rolagem.current.longe) rolarPara(x - visivel * 0.08)
      // Trinta vezes por segundo, em passos que o olho vê: cada um redesenha a cabeça da faixa.
      vez = !vez
      if (vez) return
      for (const [id, medidor] of medidores.current) {
        const nivel = (Math.round((mesa?.nivel(id) ?? 0) * 25) / 25).toFixed(2)
        if (niveis.get(id) === nivel) continue
        niveis.set(id, nivel)
        medidor.style.setProperty('--nivel', nivel)
      }
    })
  }, [aoQuadro, rolarPara])

  useEffect(() => {
    const caixa = rolo.current
    if (!caixa) return
    const rolou = () => {
      const { current } = rolagem
      current.x = caixa.scrollLeft
      // Foi a pessoa que rolou para ver outro lugar: a tela espera a agulha voltar a aparecer.
      if (Math.abs(current.x - current.pedida) > 2) current.longe = true
    }
    // O React ouve a roda sem poder impedir o zoom da página.
    const roda = (evento: WheelEvent) => {
      if (!evento.ctrlKey && !evento.metaKey) return
      evento.preventDefault()
      const { left, width } = caixa.getBoundingClientRect()
      const x = evento.clientX - left - (width - agora.current.visivel)
      agora.current.aproximar(Math.exp(-limitar(evento.deltaY, -120, 120) * 0.0025), Math.max(0, x))
    }
    caixa.addEventListener('scroll', rolou, { passive: true })
    caixa.addEventListener('wheel', roda, { passive: false })
    return () => {
      caixa.removeEventListener('scroll', rolou)
      caixa.removeEventListener('wheel', roda)
    }
  }, [])

  // ─── Gestos nos blocos ─────────────────────────────────────────────────────

  const mao = useRef({ clientX: 0, clientY: 0 })
  /** O gesto do dedo em andamento já foi tratado ao soltar, e o clique que vem depois não conta. */
  const tratado = useRef(false)
  const emCurso = useRef<Gesto>(undefined)
  const mudarGesto = (novo: Gesto | undefined) => {
    emCurso.current = novo
    setGesto(novo ?? null)
  }

  const blocoEm = (faixa: string, compasso: number) =>
    porFaixa.get(faixa)?.find(({ em, c }) => em <= compasso && compasso < em + c)
  /** Onde está o dedo: em compassos, com a parte do meio, e em linhas. */
  const pontoDe = ({ clientX, clientY }: { clientX: number; clientY: number }) => {
    const { left, top, height } = pistas.current?.getBoundingClientRect() ?? new DOMRect(0, 0, 1, 1)
    return { x: (clientX - left) / largura, y: ((clientY - top) / height) * faixas.length }
  }
  const faixaNa = (y: number) => faixas[limitar(Math.floor(y), 0, faixas.length - 1)]?.id ?? ''
  const noLugar = ({ x, y }: { x: number; y: number }) => ({
    faixa: faixaNa(y),
    compasso: limitar(Math.floor(x), 0, LIMITES.compassos - 1),
  })

  function apertou(evento: PointerEvent<HTMLDivElement>) {
    tratado.current = false
    if (evento.button !== 0 || !(evento.target instanceof Element) || evento.target.closest('.est-criar')) return
    const peca = evento.target.closest<HTMLElement>('[data-bloco]')
    const id = peca?.dataset.bloco ?? ''
    const dedo = evento.pointerType === 'touch'
    // Com o dedo, arrastar rola a tela. Só o bloco já escolhido vai junto com ele.
    if (dedo && !arranjo.marcados.has(id)) return
    tratado.current = true
    mao.current = evento
    pistas.current?.focus({ preventScroll: true })
    const { x, y } = pontoDe(evento)
    const somar = evento.shiftKey || varios
    evento.currentTarget.setPointerCapture(evento.pointerId)
    if (!peca) {
      const antes = somar ? arranjo.marcados : new Set<string>()
      return mudarGesto({ tipo: 'laco', x, y, antes, ids: antes, mudou: false })
    }
    if (somar) return arranjo.escolher(id, { compasso: Math.floor(x), somar: true })
    const jaEra = arranjo.marcados.has(id)
    if (!jaEra) arranjo.escolher(id, { compasso: Math.floor(x) })
    const caixa = peca.getBoundingClientRect()
    const perto = Math.min(PONTA, caixa.width / 4)
    const ponta = evento.clientX < caixa.left + perto ? 'inicio' : evento.clientX > caixa.right - perto ? 'fim' : null
    if (ponta) return mudarGesto({ tipo: 'estica', id, ponta, x, compassos: 0 })
    const ids = jaEra ? [...arranjo.marcados] : [id]
    mudarGesto({ tipo: 'move', id, ids, x, linha: Math.floor(y), compassos: 0, faixas: 0 })
  }

  function moveu(onde: { clientX: number; clientY: number }) {
    const { current: atual } = emCurso
    if (!atual) return
    mao.current = { clientX: onde.clientX, clientY: onde.clientY }
    const { x, y } = pontoDe(onde)
    if (atual.tipo === 'laco') {
      const [de, ate, cima, baixo] = [
        Math.min(x, atual.x),
        Math.max(x, atual.x),
        Math.min(y, atual.y),
        Math.max(y, atual.y),
      ]
      const mudou = atual.mudou || (ate - de) * largura > 4 || baixo - cima > 0.1
      if (!mudou) return
      const altura = (pistas.current?.clientHeight ?? 0) / faixas.length
      Object.assign(quadro.current?.style ?? {}, {
        left: `${de * largura}px`,
        top: `${cima * altura}px`,
        width: `${(ate - de) * largura}px`,
        height: `${(baixo - cima) * altura}px`,
      })
      const ids = new Set(atual.antes)
      faixas.forEach((uma, linha) => {
        if (linha + 1 <= cima || linha >= baixo) return
        for (const { id, em, c } of porFaixa.get(uma.id) ?? []) if (em < ate && em + c > de) ids.add(id)
      })
      if (!atual.mudou || ids.symmetricDifference(atual.ids).size > 0) mudarGesto({ ...atual, ids, mudou })
      return
    }
    const anda = Math.round(x - atual.x)
    const desce = atual.tipo === 'move' ? limitar(Math.floor(y), 0, faixas.length - 1) - atual.linha : 0
    if (anda === atual.compassos && (atual.tipo === 'estica' || desce === atual.faixas)) return
    mudarGesto(atual.tipo === 'move' ? { ...atual, compassos: anda, faixas: desce } : { ...atual, compassos: anda })
  }

  function soltou(evento: PointerEvent<HTMLDivElement>) {
    moveu(evento)
    const { current: feito } = emCurso
    mudarGesto(undefined)
    if (!feito) return
    const aqui = noLugar(pontoDe(evento))
    if (feito.tipo === 'laco') {
      if (feito.mudou) arranjo.marcar(feito.ids)
      else if (!varios) arranjo.irPara(aqui.faixa, aqui.compasso)
      return
    }
    if (feito.compassos === 0 && (feito.tipo === 'estica' || feito.faixas === 0))
      return arranjo.escolher(feito.id, { compasso: aqui.compasso })
    // Daqui em diante a música pode crescer sem a largura dos compassos mudar debaixo da mão.
    setZoom(largura)
    arranjo.levar(mudancaDo(musica, feito), feito.id)
  }

  function clicou({
    target,
    clientX,
    clientY,
    detail,
  }: {
    target: EventTarget
    clientX: number
    clientY: number
    detail: number
  }) {
    const jaFoi = tratado.current && detail > 0
    tratado.current = false
    if (jaFoi || !(target instanceof Element) || target.closest('.est-criar')) return
    const id = target.closest<HTMLElement>('[data-bloco]')?.dataset.bloco
    const aqui = noLugar(pontoDe({ clientX, clientY }))
    if (id) arranjo.escolher(id, { somar: varios, ...(detail > 0 ? { compasso: aqui.compasso } : {}) })
    else if (!varios) arranjo.irPara(aqui.faixa, aqui.compasso)
  }
  const criarEm = (onde: typeof lugar) => {
    setZoom(largura)
    arranjo.criar(onde)
  }

  // Perto da beira, a tela rola sozinha e o que está na mão continua andando.
  const arrastando = gesto !== null
  const seguir = useAtual(moveu)
  useEffect(() => {
    if (!arrastando) return
    let quadro = requestAnimationFrame(function rolar() {
      quadro = requestAnimationFrame(rolar)
      const caixa = rolo.current
      if (!caixa) return
      const { left, right, top, bottom } = caixa.getBoundingClientRect()
      const { clientX, clientY } = mao.current
      const esquerda = right - agora.current.visivel
      const passo = (valor: number, de: number, ate: number) =>
        valor > ate - BEIRA
          ? Math.min(18, (valor - ate + BEIRA) / 2)
          : valor < de + BEIRA
            ? Math.max(-18, (valor - de - BEIRA) / 2)
            : 0
      const antes = [caixa.scrollLeft, caixa.scrollTop]
      // Só rola para a esquerda quem saiu do começo: o primeiro bloco já nasce encostado na beira.
      caixa.scrollLeft += clientX < left ? 0 : passo(clientX, esquerda, right)
      caixa.scrollTop += passo(clientY, top + BEIRA, bottom)
      if (antes[0] !== caixa.scrollLeft || antes[1] !== caixa.scrollTop) seguir.current(mao.current)
    })
    return () => cancelAnimationFrame(quadro)
  }, [arrastando])

  // ─── Teclas ────────────────────────────────────────────────────────────────

  const mostrarLugar = useRef(false)
  useLayoutEffect(() => {
    if (!mostrarLugar.current) return
    mostrarLugar.current = false
    const caixa = rolo.current
    const linha = faixas.findIndex(({ id }) => id === lugar.faixa)
    if (!caixa || linha < 0) return
    const x = lugar.compasso * largura
    if (x < caixa.scrollLeft) caixa.scrollLeft = x - largura
    else if (x + largura > caixa.scrollLeft + visivel) caixa.scrollLeft = x + largura * 2 - visivel
    const altura = (pistas.current?.clientHeight ?? 0) / faixas.length
    const topo = pistas.current?.offsetTop ?? 0
    const alcance = caixa.clientHeight - topo
    if (linha * altura < caixa.scrollTop) caixa.scrollTop = linha * altura
    else if ((linha + 1) * altura > caixa.scrollTop + alcance) caixa.scrollTop = (linha + 1) * altura - alcance
  }, [lugar, largura, visivel, faixas])

  const aqui = {
    faixa: faixa?.id ?? '',
    compasso: limitar(lugar.compasso, 0, LIMITES.compassos - 1),
  }
  const debaixo = blocoEm(aqui.faixa, aqui.compasso)

  function teclou(evento: TeclaReact<HTMLDivElement>) {
    const comando = evento.ctrlKey || evento.metaKey
    const seta = SETAS[evento.key]
    if (evento.key === 'Enter' && !comando) {
      if (debaixo) arranjo.escolher(debaixo.id, { compasso: aqui.compasso })
      else criarEm(aqui)
    } else if (seta) {
      const [anda, desce] = seta
      const meu = debaixo && arranjo.marcados.has(debaixo.id) ? debaixo.id : undefined
      setZoom(largura)
      if (evento.shiftKey) {
        if (meu && anda) arranjo.levar(esticar(musica, meu, comando ? 'inicio' : 'fim', anda), meu)
      } else if (comando) {
        if (meu) arranjo.levar(mover(musica, arranjo.marcados, { compassos: anda, faixas: desce }), meu)
      } else {
        const linha = limitar(faixas.findIndex(({ id }) => id === aqui.faixa) + desce, 0, faixas.length - 1)
        const outra = faixas[linha]?.id ?? ''
        const passo =
          debaixo && anda > 0 ? debaixo.em + debaixo.c : debaixo && anda < 0 ? debaixo.em - 1 : aqui.compasso + anda
        const compasso = limitar(passo, 0, total - 1)
        const alvo = blocoEm(outra, compasso)
        if (!alvo) arranjo.irPara(outra, compasso, { somar: varios })
        else if (varios && arranjo.marcados.has(alvo.id)) arranjo.abrir(alvo.id, compasso)
        else arranjo.escolher(alvo.id, { compasso: desce ? compasso : alvo.em, somar: varios })
      }
    } else return
    mostrarLugar.current = true
    evento.preventDefault()
  }

  const comandos = {
    copiar: arranjo.copiar,
    colar() {
      setZoom(largura)
      mostrarLugar.current = true
      arranjo.colar()
    },
    duplicar() {
      setZoom(largura)
      mostrarLugar.current = true
      if (secao) arranjo.mudar(duplicarSecao(musica, secao.id))
      else arranjo.duplicar()
    },
    apagar() {
      if (secao) arranjo.mudar({ secoes: { tirar: [secao.id] } })
      else arranjo.apagar()
    },
    soltar() {
      mudarGesto(undefined)
      arranjo.soltar()
    },
  }
  const atalhos = useAtual({ comandos, tem: marcados.size > 0 || secao !== undefined })
  useEffect(() => {
    const tecla = (evento: KeyboardEvent) => {
      if (zona.current !== 'blocos') return
      if (
        evento.target instanceof Element &&
        evento.target.closest('input:not([type=range]), select, textarea, dialog')
      )
        return
      const { comandos, tem } = atalhos.current
      const comando = (evento.ctrlKey || evento.metaKey) && !evento.shiftKey && !evento.altKey
      if (comando && evento.code === 'KeyV') comandos.colar()
      else if (!tem) return
      else if (comando && evento.code === 'KeyC' && !window.getSelection()?.toString()) comandos.copiar()
      else if (comando && evento.code === 'KeyD') comandos.duplicar()
      else if (evento.key === 'Delete' || evento.key === 'Backspace') comandos.apagar()
      else if (evento.key === 'Escape') comandos.soltar()
      else return
      evento.preventDefault()
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [zona])

  // ─── Seções ────────────────────────────────────────────────────────────────

  const [nova, setNova] = useState('')
  const criarSecao = (em: number) => {
    const igual = musica.secoes.find((esta) => esta.em === em)
    if (igual) return arranjo.escolherSecao(igual.id)
    if (em >= dados.compassos) return
    const criada: Secao = { id: novoId(), nome: t('secaoNumero', { numero: musica.secoes.length + 1 }), em }
    if (!arranjo.mudar({ secoes: { por: [criada] } })) return
    setNova(criada.id)
    arranjo.escolherSecao(criada.id)
  }

  const nomeDa = (uma: (typeof faixas)[number]) => uma.nome || t(`som_${uma.som}`)

  return (
    <section className="est-faixas" aria-label={t('faixas')}>
      <div className="est-arranjo" role="toolbar" aria-label={t('arranjo')}>
        <NovaFaixa sala={sala} som={som} t={t} escolher={(id) => arranjo.irPara(id, 0)} />
        {secao ? (
          <BarraDaSecao key={secao.id} {...{ sala, arranjo, secao, t }} nova={secao.id === nova} comandos={comandos} />
        ) : (
          <div className="est-grupo est-dos-blocos">
            <button type="button" className="est-texto" aria-pressed={varios} onClick={() => setVarios(!varios)}>
              {t('escolherVarios')}
            </button>
            {(
              [
                ['copiar', marcados.size > 0, comandos.copiar, 'Ctrl+C'],
                ['colar', arranjo.temCopia, comandos.colar, 'Ctrl+V'],
                ['duplicar', marcados.size > 0, comandos.duplicar, 'Ctrl+D'],
                [
                  'dividir',
                  musica.blocos.some(({ id, c }) => c > 1 && marcados.has(id)),
                  () => arranjo.dividir(Math.round(som.posicao() / COMPASSO)),
                  t('dividirSobre'),
                ],
                ['apagar', marcados.size > 0, comandos.apagar, 'Delete'],
              ] as const
            ).map(([nome, pode, fazer, dica]) => (
              <button key={nome} type="button" className="est-texto" disabled={!pode} title={dica} onClick={fazer}>
                {t(nome)}
              </button>
            ))}
          </div>
        )}
        <div className="est-grupo est-da-musica">
          <button
            type="button"
            className="est-texto"
            title={t('novaSecaoSobre', { numero: Math.min(aqui.compasso, dados.compassos - 1) + 1 })}
            onClick={() => criarSecao(Math.min(aqui.compasso, dados.compassos - 1))}
          >
            {t('novaSecao')}
          </button>
          <MenuDeCompassos {...{ sala, som, arranjo, t }} compasso={aqui.compasso} />
        </div>
        <div className="est-grupo est-zoom">
          <BotaoDesenho desenho="menos" nome={t('afastar')} onClick={() => aproximar(1 / 1.5)} />
          <BotaoDesenho desenho="mais" nome={t('aproximar')} onClick={() => aproximar(1.5)} />
          <BotaoDesenho
            desenho="tudo"
            nome={t('verTudo')}
            onClick={() => {
              setZoom(inteira)
              rolarPara(0)
            }}
          />
        </div>
      </div>

      <section
        ref={rolo}
        className="est-linha-do-tempo"
        data-arrastando={gesto?.tipo === 'laco' ? undefined : gesto?.tipo}
        aria-label={t('linhaDoTempo')}
        data-largura={largura}
        style={{ gridTemplateColumns: `var(--esquerda) ${total * largura}px` }}
      >
        <div className="est-canto">
          {trecho && (
            <button type="button" className="est-trecho-fora" onClick={() => sala.repetir(null)}>
              <Figura nome="repetir" />
              {t('pararRepeticao')}
            </button>
          )}
        </div>
        <div className="est-topo-do-tempo">
          <div style={{ width: inteiro }}>
            <div
              className="est-secoes"
              role="group"
              aria-label={t('secoes')}
              title={t('secoesSobre')}
              onDoubleClick={({ clientX, currentTarget }) =>
                criarSecao(Math.max(0, Math.floor((clientX - currentTarget.getBoundingClientRect().left) / largura)))
              }
            >
              {vista.secoes.length === 0 && <p>{t('semSecoes')}</p>}
              {vista.secoes
                .toSorted((a, b) => a.em - b.em)
                .map(({ id, nome, em }, ordem, todas) => (
                  <button
                    key={id}
                    type="button"
                    className="est-secao"
                    aria-pressed={id === secao?.id}
                    style={noTempo(em, (todas[ordem + 1]?.em ?? compassos) - em)}
                    onClick={() => arranjo.escolherSecao(id)}
                  >
                    <span>{nome || t('secaoSemNome')}</span>
                  </button>
                ))}
            </div>
            <Regua {...{ sala, som, t, largura, total, aCada, ponteiro }} compassos={dados.compassos} />
          </div>
        </div>
        <div className="est-cabecas">
          {faixas.map((uma) => (
            <Cabeca
              key={uma.id}
              {...{ faixa: uma, t, alternarSolo, medidores }}
              mudar={sala.mudarFaixa}
              escolher={arranjo.escolherFaixa}
              escolhida={uma.id === faixa?.id}
              solo={solos.has(uma.id)}
              chegando={carregando.has(uma.som)}
              aqui={pessoas.flatMap(({ me, faixa, nome = '?', cor }) =>
                !me && faixa === uma.id ? `${cor} ${nome}` : [],
              )}
            />
          ))}
        </div>
        <div
          ref={pistas}
          className="est-pistas"
          tabIndex={0}
          role="application"
          aria-label={t('linhaDoTempo')}
          aria-describedby="est-dica-do-tempo"
          aria-activedescendant={debaixo ? `est-bloco-${debaixo.id}` : 'est-lugar'}
          onKeyDown={teclou}
          onPointerDown={apertou}
          onPointerMove={moveu}
          onPointerUp={soltou}
          onPointerCancel={() => mudarGesto(undefined)}
          onClick={clicou}
          onDoubleClick={(evento) => {
            const onde = noLugar(pontoDe(evento))
            if (!blocoEm(onde.faixa, onde.compasso)) criarEm(onde)
          }}
        >
          <div className="est-pistas-dentro" style={{ width: inteiro }}>
            <i className="est-depois-do-fim" style={noTempo(compassos)} />
            <i className="est-riscos" style={{ backgroundSize: `${parte(aCada, LIMITES.compassos)} 100%` }} />
            {faixas.map((uma) => {
              const aberta = uma.id === faixa?.id && bloco !== undefined
              const parte = aberta && padrao !== undefined && padrao.c > janela.quantos
              return (
                <Pista
                  key={uma.id}
                  id={uma.id}
                  nome={nomeDa(uma)}
                  cor={uma.cor}
                  muda={uma.mudo}
                  blocos={porFaixa.get(uma.id) ?? SEM_BLOCOS}
                  {...{ porPadrao, nomes, desenhos, marcados, t }}
                  aberto={aberta ? bloco.id : ''}
                  padrao={aberta ? bloco.p : ''}
                  janela={parte ? janela.compasso : 0}
                  quantos={parte ? janela.quantos : 0}
                />
              )
            })}
            {!debaixo && !gesto && faixa && (
              <div
                id="est-lugar"
                className="est-lugar"
                data-cor={faixa.cor}
                style={{
                  ...noTempo(aqui.compasso, 1),
                  top: parte(faixas.indexOf(faixa), faixas.length),
                  height: parte(1, faixas.length),
                }}
              >
                <span className="est-so-leitor">
                  {t('lugarVazio', { faixa: nomeDa(faixa), numero: aqui.compasso + 1 })}
                </span>
                <button
                  type="button"
                  tabIndex={-1}
                  className="est-criar"
                  aria-label={t('criarBloco', { faixa: nomeDa(faixa), numero: aqui.compasso + 1 })}
                  title={t('criarBloco', { faixa: nomeDa(faixa), numero: aqui.compasso + 1 })}
                  onClick={() => criarEm(aqui)}
                >
                  <Figura nome="mais" />
                </button>
              </div>
            )}
            <i ref={quadro} className="est-laco" hidden={!(gesto?.tipo === 'laco' && gesto.mudou)} />
            <div ref={agulha} className="est-agulha" />
          </div>
        </div>
      </section>
      <p id="est-dica-do-tempo" className="est-dica">
        {t('dicaDoTempo')}
      </p>
    </section>
  )
}
const SEM_BLOCOS: Bloco[] = []

/** Deixa a animação neste ponto. Andando, só a corrige se ela se afastou: a volta de um trecho, ou outro "tocar". */
function acertar(animacao: Animation, ms: number, andando: boolean) {
  if (andando !== (animacao.playState === 'running')) {
    if (andando) animacao.play()
    else animacao.pause()
  }
  if (Math.abs(Number(animacao.currentTime ?? -1) - ms) > (andando ? 25 : 0)) animacao.currentTime = ms
}

// ─── A régua ─────────────────────────────────────────────────────────────────

/** Clicar toca dali; arrastar marca o trecho que se repete. */
function Regua({
  sala,
  som,
  t,
  compassos,
  largura,
  total,
  aCada,
  ponteiro,
}: {
  sala: Sala
  som: SomDoEstudio
  t: Traduzir
  compassos: number
  largura: number
  total: number
  aCada: number
  ponteiro: RefObject<HTMLElement | null>
}) {
  const [arrasto, setArrasto] = useState<{ de: number; ate: number } | null>(null)
  const compassoEm = ({ currentTarget, clientX }: PointerEvent<HTMLElement>) =>
    limitar(Math.floor((clientX - currentTarget.getBoundingClientRect().left) / largura), 0, compassos - 1)
  const emTiques = ({ de, ate }: { de: number; ate: number }) => ({
    de: Math.min(de, ate) * COMPASSO,
    ate: (Math.max(de, ate) + 1) * COMPASSO,
  })
  const marcado = arrasto ? emTiques(arrasto) : sala.trecho
  return (
    <button
      type="button"
      tabIndex={-1}
      className="est-regua"
      aria-label={t('regua')}
      title={t('regua')}
      onPointerDown={(evento) => {
        if (evento.button !== 0) return
        const de = compassoEm(evento)
        evento.currentTarget.setPointerCapture(evento.pointerId)
        setArrasto({ de, ate: de })
      }}
      onPointerMove={(evento) => {
        const ate = compassoEm(evento)
        if (arrasto && ate !== arrasto.ate) setArrasto({ ...arrasto, ate })
      }}
      onPointerCancel={() => setArrasto(null)}
      onPointerUp={() => {
        if (!arrasto) return
        setArrasto(null)
        if (arrasto.de === arrasto.ate) som.tocar(arrasto.de * COMPASSO)
        else sala.repetir(emTiques(arrasto))
      }}
    >
      {Array.from({ length: Math.ceil(total / aCada) }, (_, k) => (
        <span key={k} data-fora={k * aCada >= compassos || undefined} style={noTempo(k * aCada)}>
          {k * aCada + 1}
        </span>
      ))}
      {marcado && (
        <i className="est-trecho" style={noTempo(marcado.de / COMPASSO, (marcado.ate - marcado.de) / COMPASSO)} />
      )}
      <i ref={ponteiro} className="est-ponteiro" />
    </button>
  )
}

// ─── A barra ─────────────────────────────────────────────────────────────────

function BarraDaSecao({
  sala,
  arranjo,
  secao,
  nova,
  comandos,
  t,
}: {
  sala: Sala
  arranjo: Arranjo
  secao: Secao
  nova: boolean
  comandos: { duplicar: () => void; apagar: () => void; soltar: () => void }
  t: Traduzir
}) {
  const onde = trechoDaSecao(arranjo.musica, secao.id)
  return (
    <div className="est-grupo est-da-secao">
      <Campo
        className="est-nome-da-secao"
        valor={secao.nome}
        jaEscrevendo={nova}
        maxLength={LIMITES.nome}
        aria-label={t('nomeDaSecao')}
        list="est-secoes-comuns"
        aoMudar={(nome) => arranjo.mudar({ secoes: { por: [{ ...secao, nome }] } })}
      />
      <datalist id="est-secoes-comuns">
        {(['introducao', 'verso', 'preRefrao', 'refrao', 'ponte', 'final'] as const).map((nome) => (
          <option key={nome} value={t(`secao_${nome}`)} />
        ))}
      </datalist>
      <button type="button" className="est-texto" title={t('duplicarSecaoSobre')} onClick={comandos.duplicar}>
        {t('duplicarSecao')}
      </button>
      <button
        type="button"
        className="est-texto"
        onClick={() => onde && sala.repetir({ de: onde.de * COMPASSO, ate: onde.ate * COMPASSO })}
      >
        {t('repetirSecao')}
      </button>
      <button type="button" className="est-texto" title={t('tirarSecaoSobre')} onClick={comandos.apagar}>
        {t('tirarSecao')}
      </button>
      <BotaoDesenho desenho="tirar" nome={t('fecharSecao')} onClick={comandos.soltar} />
    </div>
  )
}

/** O que se faz com a música inteira: vale para a seção escolhida, o trecho marcado na régua ou o compasso escolhido. */
function MenuDeCompassos({
  sala,
  som,
  arranjo,
  compasso,
  t,
}: {
  sala: Sala
  som: SomDoEstudio
  arranjo: Arranjo
  compasso: number
  t: Traduzir
}) {
  const { musica, secao } = arranjo
  const { trecho } = sala
  const marcado = trecho && { de: Math.floor(trecho.de / COMPASSO), ate: Math.ceil(trecho.ate / COMPASSO) }
  const um = Math.min(compasso, musica.compassos - 1)
  const { de, ate } = (secao && trechoDaSecao(musica, secao.id)) ?? marcado ?? { de: um, ate: um + 1 }
  const [numero, count] = [de + 1, ate - de]
  const tiques = { de: de * COMPASSO, ate: ate * COMPASSO }
  return (
    <Menu nome={t('compassos')}>
      <p>
        <strong>{count === 1 ? t('compassoUm', { de: numero }) : t('compassoVarios', { de: numero, ate })}</strong>
      </p>
      <button type="button" data-fecha onClick={() => som.tocar(tiques.de)}>
        {t('tocarDaqui')}
      </button>
      <button type="button" data-fecha onClick={() => sala.repetir(tiques)}>
        {t('repetirEstes')}
      </button>
      <button type="button" data-fecha onClick={() => arranjo.mudar(inserirCompassos(musica, de, count))}>
        {t('inserirCompassos', { count })}
      </button>
      <button
        type="button"
        data-fecha
        disabled={count >= musica.compassos}
        onClick={() => arranjo.mudar(tirarCompassos(musica, de, count))}
      >
        {t('tirarCompassos', { count })}
      </button>
      <p className="est-nota">{t('compassosDica')}</p>
    </Menu>
  )
}

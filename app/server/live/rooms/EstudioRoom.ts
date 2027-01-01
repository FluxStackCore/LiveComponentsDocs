import { LiveRoom } from '@fluxstack/live'
import { EXEMPLOS } from '@shared/estudio/exemplos'
import {
  COMPASSO,
  corrido,
  criarFaixa,
  type Dados,
  diferenca,
  dobrar,
  entre,
  type Faixa,
  LIMITES,
  limparDados,
  limparFaixa,
  LISTAS,
  type Mudanca,
  mudancaEntre,
  mudarMusica,
  type Musica,
  novoId,
  type Som,
  type Transporte,
  type Trecho,
} from '@shared/estudio/musica'
import type { Novidade, Retrato } from '@shared/estudio/novidade'

/** Tudo o que as telas mostram. Fica em `meta`, só no servidor: a cada tela vai só o que mudou. */
export interface Estudio extends Musica {
  transporte: Transporte
  trecho: Trecho | null
  /** Ninguém mexeu desde que a sala abriu: quem tem uma cópia desta música pode trazê-la de volta. */
  intacta: boolean
}

export interface Pessoa {
  nome: string
  cor: number
  /** A faixa em que a pessoa está. */
  faixa: string
}

/** Notas tocadas na hora: `[nota, volume]`, com volume 0 para soltar. */
export interface Toque {
  quem: string
  cor: number
  f: string
  sons: [n: number, v: number][]
}

interface Eventos {
  /** O tempo, o nome, o tom: cada componente os mostra no estado dele. */
  mudou: Record<string, never>
  novidade: Novidade
  toque: Toque
}

/** Notas que soam na música toda. Sem isto, poucas notas em centenas de blocos empilhados travariam quem está na sala. */
const SOAM = 60_000

const PARADO: Transporte = { tocando: false, inicio: 0, de: 0 }
/** Tempo para o aviso de "tocar" chegar a todos antes de a música começar. */
const LARGADA_MS = 180
const TRECHO_MINIMO = COMPASSO / 4
/** Trocar a música inteira a manda de novo a todos. */
const TROCA_MS = 1500
const GUARDADAS = 200
const UM_DIA_MS = 24 * 60 * 60 * 1000

/** Salas em que não há mais ninguém. Ficam na memória por um dia: reiniciar o servidor as apaga. */
const guardadas = new Map<string, { estudio: Estudio; em: number }>()

function guardar(id: string, estudio: Estudio) {
  const agora = Date.now()
  for (const [outra, { em }] of guardadas) if (agora - em > UM_DIA_MS) guardadas.delete(outra)
  guardadas.delete(id)
  guardadas.set(id, { estudio: { ...estudio, transporte: PARADO }, em: agora })
  const [maisVelha] = guardadas.keys()
  if (guardadas.size > GUARDADAS && maisVelha !== undefined) guardadas.delete(maisVelha)
}

const quantos = (lista: unknown) => (Array.isArray(lista) ? lista.length : 0)

/** O que um navegador pode mandar de uma vez: conferir custa, e a sala aberta recebe qualquer pessoa. */
const cabeNumEnvio = (mudanca: Mudanca) =>
  LISTAS.every((lista) => {
    const troca = mudanca?.[lista]
    const limite = lista === 'notas' ? LIMITES.porVez : LIMITES[lista]
    return quantos(troca?.por) <= limite && quantos(troca?.tirar) <= LIMITES[lista]
  })

function cabeNoOuvido({ padroes, blocos, notas }: Musica): boolean {
  /** Quantas notas começam em cada compasso do padrão. */
  const noPadrao = new Map(padroes.map(({ id, c }) => [id, new Array<number>(c).fill(0)]))
  for (const { p, i } of notas) {
    const conta = noPadrao.get(p)
    if (conta) conta[Math.floor(i / COMPASSO)]! += 1
  }
  let soam = 0
  for (const { p, c, de } of blocos) {
    const conta = noPadrao.get(p) ?? [0]
    for (let k = 0; k < c; k++) soam += conta[(de + k) % conta.length] ?? 0
  }
  return soam <= SOAM
}

export class EstudioRoom extends LiveRoom<Record<string, never>, { estudio: Estudio }, Eventos, Pessoa> {
  static roomName = 'estudio'
  static presence = true
  static defaultState = {}
  static defaultMeta = {
    estudio: { ...EXEMPLOS.samba(), transporte: PARADO, trecho: null, intacta: true } as Estudio,
  }
  static $options = { maxMembers: 16 }

  onCreate() {
    const guardada = guardadas.get(this.id)
    if (guardada) this.meta.estudio = guardada.estudio
    guardadas.delete(this.id)
  }

  onLeave() {
    if (this.memberCount === 0) this.mudarTransporte(PARADO)
  }

  onDestroy() {
    guardar(this.id, this.meta.estudio)
  }

  /** Sobe a cada novidade. */
  private v = 0
  private ultimaTroca = 0

  retrato(): Retrato {
    const { transporte: _, trecho: __, intacta: ___, ...musica } = this.meta.estudio
    return { v: this.v, musica }
  }

  /** Guarda, conta às telas o que mudou de fato (a lista que não mudou é o mesmo objeto) e devolve a versão. */
  private mudar(partes: Partial<Estudio>, intacta = false): number {
    const { estudio } = this.meta
    const novo: Estudio = { ...estudio, ...partes, intacta: estudio.intacta }
    const mudaram = (Object.keys(novo) as (keyof Estudio)[]).filter((campo) => novo[campo] !== estudio[campo])
    if (mudaram.length === 0) return this.v
    this.meta.estudio = { ...novo, intacta }
    const faixas = diferenca(estudio.faixas, novo.faixas)
    const mudanca = mudancaEntre(estudio, novo)
    if (faixas || Object.keys(mudanca).length > 0) this.contar({ ...(faixas && { faixas }), mudanca })
    const nasListas = new Set<string>(['faixas', ...LISTAS])
    if (intacta !== estudio.intacta || mudaram.some((campo) => !nasListas.has(campo))) this.emit('mudou', {})
    return this.v
  }

  private contar(novidade: Omit<Novidade, 'v'>) {
    this.emit('novidade', { v: ++this.v, ...novidade })
  }

  // ─── A música ──────────────────────────────────────────────────────────────

  /** `cheia`: toca notas demais. `cedo`: acabaram de trocar. */
  abrir(musica: Musica): number | 'cheia' | 'cedo' {
    if (!cabeNoOuvido(musica)) return 'cheia'
    const agora = Date.now()
    if (agora - this.ultimaTroca < TROCA_MS) return 'cedo'
    this.ultimaTroca = agora
    this.meta.estudio = { ...musica, transporte: PARADO, trecho: null, intacta: false }
    this.contar({ musica })
    this.emit('mudou', {})
    return this.v
  }

  /** Notas, blocos, padrões, seções e tamanho. Devolve `null`, e não muda nada, se passa de algum limite. */
  editar(mudanca: Mudanca): number | null {
    const feita = cabeNumEnvio(mudanca) ? mudarMusica(this.meta.estudio, mudanca) : null
    if (!feita || !cabeNoOuvido(feita.musica)) return null
    return this.mudar({ ...feita.musica, ...this.tempoCom(feita.musica) })
  }

  ajustar(valor: unknown): number {
    const { estudio } = this.meta
    const dados: Dados = limparDados(valor, estudio)
    const cortada = dados.compassos < estudio.compassos ? mudarMusica(estudio, { compassos: dados.compassos }) : null
    return this.mudar({ ...cortada?.musica, ...dados, ...this.tempoCom(dados) })
  }

  /** O trecho e o transporte com outro BPM ou outro tamanho, sem a música pular. */
  private tempoCom({ bpm, compassos }: Pick<Dados, 'bpm' | 'compassos'>): Partial<Estudio> {
    const { estudio } = this.meta
    if (bpm === estudio.bpm && compassos === estudio.compassos) return {}
    const fim = compassos * COMPASSO
    let { trecho } = estudio
    if (trecho && trecho.ate > fim) trecho = fim - trecho.de >= TRECHO_MINIMO ? { de: trecho.de, ate: fim } : null
    const transporte = estudio.transporte.tocando ? this.noMesmoPonto() : estudio.transporte
    return { trecho, transporte: transporte.de < fim ? transporte : { ...transporte, de: trecho?.de ?? 0 } }
  }

  // ─── Faixas ────────────────────────────────────────────────────────────────

  novaFaixa(som: Som): string | null {
    const { faixas } = this.meta.estudio
    if (faixas.length >= LIMITES.faixas) return null
    const usadas = new Set(faixas.map(({ cor }) => cor))
    const cor = [1, 2, 3, 4, 5, 6, 7, 8].find((livre) => !usadas.has(livre)) ?? (faixas.length % 8) + 1
    const faixa = criarFaixa(som, novoId(), cor)
    this.mudar({ faixas: [...faixas, faixa] })
    return faixa.id
  }

  mudarFaixa(id: string, valor: unknown): number {
    const { faixas } = this.meta.estudio
    return this.mudar({ faixas: faixas.map((faixa): Faixa => (faixa.id === id ? limparFaixa(valor, faixa) : faixa)) })
  }

  /** Os padrões, os blocos e as notas dela vão junto. */
  tirarFaixa(id: string): number {
    const { estudio } = this.meta
    const faixas = estudio.faixas.filter((faixa) => faixa.id !== id)
    if (faixas.length === estudio.faixas.length) return this.v
    return this.mudar(mudarMusica({ ...estudio, faixas }, {})?.musica ?? {})
  }

  // ─── Tocar junto ───────────────────────────────────────────────────────────

  tocar(de: number, contagem: boolean) {
    const { bpm, compassos } = this.meta.estudio
    const ponto = Math.min(Math.max(0, de), compassos * COMPASSO - 1)
    const espera = contagem ? (60_000 / bpm) * 4 : 0
    this.mudarTransporte({ tocando: true, inicio: Date.now() + LARGADA_MS + espera, de: ponto })
  }

  parar() {
    const { transporte } = this.meta.estudio
    this.mudarTransporte({ tocando: false, inicio: 0, de: transporte.tocando ? this.ponto() : 0 })
  }

  /** `null`, ou curto demais: a música toda. */
  repetir(pedido: Trecho | null) {
    const { estudio } = this.meta
    const fim = estudio.compassos * COMPASSO
    const de = Math.round(entre(pedido?.de, 0, fim, 0))
    const ate = Math.round(entre(pedido?.ate, 0, fim, 0))
    const trecho = ate - de >= TRECHO_MINIMO ? { de, ate } : null
    const transporte = estudio.transporte.tocando ? this.noMesmoPonto() : estudio.transporte
    this.mudar({ trecho, transporte }, estudio.intacta)
  }

  private mudarTransporte(transporte: Transporte) {
    this.mudar({ transporte }, this.meta.estudio.intacta)
  }

  /** Onde a música está agora, com as voltas já descontadas. */
  private ponto(): number {
    const { transporte, trecho, bpm, compassos } = this.meta.estudio
    const volta = trecho ?? { de: 0, ate: compassos * COMPASSO }
    return Math.max(0, Math.floor(dobrar(corrido(transporte, bpm, Date.now()), volta)))
  }

  /** Muda a conta do tempo sem a música pular: o novo começo é o ponto de agora. */
  private noMesmoPonto(): Transporte {
    const { transporte } = this.meta.estudio
    const agora = Date.now()
    if (agora < transporte.inicio) return transporte
    return { tocando: true, inicio: agora, de: this.ponto() }
  }
}

import { LiveRoom } from '@fluxstack/live'
import { EXEMPLOS } from '@shared/estudio/exemplos'
import {
  COMPASSO,
  corrido,
  criarFaixa,
  type Dados,
  dobrar,
  type Faixa,
  LIMITES,
  limparDados,
  limparFaixa,
  limparNota,
  type Musica,
  novoId,
  type Som,
  type Transporte,
  type Trecho,
} from '@shared/estudio/musica'

/** Tudo o que as telas mostram. Fica em `meta`: cada componente manda ao seu navegador só o que mudou. */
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
  mudou: { campos: (keyof Estudio)[] }
  toque: Toque
}

const PARADO: Transporte = { tocando: false, inicio: 0, de: 0 }
/** Tempo para o aviso de "tocar" chegar a todos antes de a música começar. */
const LARGADA_MS = 180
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

  private mudar(partes: Partial<Estudio>) {
    this.meta.estudio = { ...this.meta.estudio, intacta: false, ...partes }
    this.emit('mudou', { campos: Object.keys(partes) as (keyof Estudio)[] })
  }

  // ─── A música ──────────────────────────────────────────────────────────────

  abrir(musica: Musica) {
    this.mudar({ ...musica, transporte: PARADO, trecho: null })
  }

  ajustar(valor: unknown) {
    const { estudio } = this.meta
    const dados: Dados = limparDados(valor, estudio)
    const fim = dados.compassos * COMPASSO
    const partes: Partial<Estudio> = { ...dados }
    if (dados.bpm !== estudio.bpm && estudio.transporte.tocando) partes.transporte = this.noMesmoPonto()
    if (dados.compassos < estudio.compassos) {
      partes.notas = estudio.notas
        .filter(({ i }) => i < fim)
        .map((nota) => ({ ...nota, d: Math.min(nota.d, fim - nota.i) }))
      if (estudio.trecho && estudio.trecho.ate > fim) partes.trecho = null
    }
    this.mudar(partes)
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

  mudarFaixa(id: string, valor: unknown) {
    const { faixas } = this.meta.estudio
    if (!faixas.some((faixa) => faixa.id === id)) return
    this.mudar({ faixas: faixas.map((faixa): Faixa => (faixa.id === id ? limparFaixa(valor, faixa) : faixa)) })
  }

  tirarFaixa(id: string) {
    const { faixas, notas } = this.meta.estudio
    this.mudar({ faixas: faixas.filter((faixa) => faixa.id !== id), notas: notas.filter(({ f }) => f !== id) })
  }

  // ─── Notas ─────────────────────────────────────────────────────────────────

  /** Põe (ou troca, se o id já existe) e tira. Devolve `false` se a música está cheia. */
  editar(por: readonly unknown[], tirar: readonly unknown[]): boolean {
    const { faixas, notas, compassos } = this.meta.estudio
    const ids = new Set(faixas.map(({ id }) => id))
    const todas = new Map(notas.map((nota) => [nota.id, nota]))
    for (const id of tirar.slice(0, LIMITES.notas)) if (typeof id === 'string') todas.delete(id)
    for (const valor of por.slice(0, LIMITES.porVez)) {
      const nota = limparNota(valor, ids, compassos)
      if (nota) todas.set(nota.id, nota)
    }
    if (todas.size > LIMITES.notas) return false
    this.mudar({ notas: [...todas.values()] })
    return true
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

  repetir(trecho: Trecho | null) {
    const { estudio } = this.meta
    const partes: Partial<Estudio> = { trecho, intacta: estudio.intacta }
    if (estudio.transporte.tocando) partes.transporte = this.noMesmoPonto()
    this.mudar(partes)
  }

  private mudarTransporte(transporte: Transporte) {
    this.mudar({ transporte, intacta: this.meta.estudio.intacta })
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

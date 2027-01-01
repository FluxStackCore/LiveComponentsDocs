import { LiveComponent, LiveError } from '@fluxstack/live'
import { type Exemplo, EXEMPLOS } from '@shared/estudio/exemplos'
import {
  COMPASSO,
  entre,
  type Faixa,
  limparMusica,
  limparNome,
  LIMITES,
  type Mudanca,
  SONS,
  type Dados,
  type Trecho,
} from '@shared/estudio/musica'
import type { Retrato } from '@shared/estudio/novidade'
import { type Estudio, EstudioRoom, type Toque } from './rooms/EstudioRoom'

/** Uma sala só de quem recebeu o endereço, ou a aberta, em que qualquer um entra. */
const CODIGO = /^([a-z0-9]{12}|aberta)$/
/** A música inteira pode pesar meio megabyte: uma por vez para cada pessoa, e quem pede demais é recusado. */
const RETRATO_MS = 300
const FILA_MS = 1500

export class LiveEstudio extends LiveComponent<typeof LiveEstudio.defaultState> {
  static componentName = 'LiveEstudio'
  static publicActions = [
    'entrar',
    'tudo',
    'apresentar',
    'olhar',
    'hora',
    'tocarNotas',
    'editar',
    'ajustar',
    'abrir',
    'exemplo',
    'novaFaixa',
    'mudarFaixa',
    'tirarFaixa',
    'tocar',
    'parar',
    'repetir',
  ] as const
  static updatableFields = [] as const // tudo passa pelas ações, que conferem o que chega
  static actionRateLimit = { maxCalls: 80, windowMs: 1000 }
  // A música não fica aqui: as milhares de notas vão uma vez, na entrada, e depois só o que muda (`Novidade`).
  static defaultState = {
    codigo: '',
    estudio: null as Omit<Estudio, 'faixas' | 'padroes' | 'blocos' | 'secoes' | 'notas'> | null,
  }

  private sair?: () => void
  private cor = 1
  private proximoRetrato = 0

  private get sala() {
    if (!this.state.codigo) throw new LiveError('FORA', 'Entre numa sala primeiro.')
    return this.$room(EstudioRoom, this.state.codigo)
  }

  // ─── Gente ─────────────────────────────────────────────────────────────────

  async entrar({ codigo, nome, cor }: { codigo: string; nome: string; cor: number }): Promise<Retrato> {
    if (!CODIGO.test(codigo)) throw new LiveError('CODIGO', 'Este endereço não é de uma sala.')
    const anterior = this.state.codigo
    if (anterior === codigo) return this.tudo()
    const sala = this.$room(EstudioRoom, codigo)
    const { rejected } = await sala.join()
    if (rejected) throw new LiveError('CHEIA', 'Esta sala está cheia.')
    this.sair?.()
    this.sair = sala.on('mudou', () => this.mostrar())
    this.setState({ codigo })
    this.mostrar()
    this.apresentar({ nome, cor })
    if (anterior) await this.$room(EstudioRoom, anterior).leave()
    return this.tudo()
  }

  /** A música inteira, para começar ou recomeçar. */
  async tudo(): Promise<Retrato> {
    const agora = Date.now()
    const espera = this.proximoRetrato - agora
    if (espera > FILA_MS) throw new LiveError('CALMA', 'Espere um instante e tente de novo.')
    this.proximoRetrato = Math.max(agora, this.proximoRetrato) + RETRATO_MS
    if (espera > 0) await Bun.sleep(espera)
    return this.sala.retrato()
  }

  private mostrar() {
    const { faixas: _, padroes: __, blocos: ___, secoes: ____, notas: _____, ...estudio } = this.sala.meta.estudio
    this.state.estudio = estudio
  }

  apresentar({ nome, cor }: { nome: string; cor: number }) {
    this.cor = Math.round(entre(cor, 1, 8, 1))
    this.sala.presence.set({ nome: limparNome(nome).trim() || '?', cor: this.cor })
  }

  olhar({ faixa }: { faixa: string }) {
    this.sala.presence.set({ faixa: String(faixa).slice(0, 16) })
  }

  /** O navegador compara com o relógio dele, para todos tocarem o mesmo ponto ao mesmo tempo. */
  hora() {
    return Date.now()
  }

  /** O que alguém toca agora, num teclado. Vai para os outros sem passar pelo estado: não fica guardado. */
  tocarNotas({ f, sons }: { f: string; sons: [number, number][] }) {
    if (!Array.isArray(sons) || !this.sala.meta.estudio.faixas.some(({ id }) => id === f)) return
    const limpos = sons
      .slice(0, 24)
      .map((som): [number, number] => [Math.round(entre(som?.[0], 0, 127, 60)), Math.round(entre(som?.[1], 0, 127, 0))])
    const toque: Toque = { quem: this.id, cor: this.cor, f, sons: limpos }
    this.sala.emit('toque', toque)
  }

  // ─── Música ────────────────────────────────────────────────────────────────

  /** Notas, blocos, padrões e seções: a mudança entra inteira, ou nada dela entra. Devolve a versão em que ela está. */
  editar(mudanca: Mudanca): number {
    const v = this.sala.editar(mudanca)
    if (v === null) throw new LiveError('NOTAS', 'Não coube: a música chegou ao limite do estúdio.')
    return v
  }

  ajustar(dados: Partial<Dados>): number {
    return this.sala.ajustar(dados)
  }

  /** Troca a música inteira: arquivo aberto, cópia que o navegador guardou ou `{ seIntacta }` ao voltar para a sala. */
  abrir({ musica, seIntacta = false }: { musica: unknown; seIntacta?: boolean }): number {
    const { sala } = this
    if (seIntacta && !sala.meta.estudio.intacta) return sala.retrato().v
    const limpa = limparMusica(musica)
    if (limpa.faixas.length === 0) throw new LiveError('VAZIA', 'Não há nenhuma faixa neste arquivo.')
    return this.trocou(sala.abrir(limpa))
  }

  exemplo({ nome }: { nome: Exemplo }): number | undefined {
    if (!Object.hasOwn(EXEMPLOS, nome)) return
    return this.trocou(this.sala.abrir(EXEMPLOS[nome]()))
  }

  private trocou(v: ReturnType<EstudioRoom['abrir']>): number {
    if (v === 'cheia') throw new LiveError('NOTAS', 'Esta música tem notas demais para o estúdio.')
    if (v === 'cedo') throw new LiveError('CALMA', 'Espere um instante para trocar a música de novo.')
    return v
  }

  novaFaixa({ som }: { som: string }) {
    const conhecido = SONS.find(({ id }) => id === som)
    const id = conhecido ? this.sala.novaFaixa(conhecido.id) : null
    if (!id) throw new LiveError('FAIXAS', `Cabem até ${LIMITES.faixas} faixas.`)
    return id
  }

  mudarFaixa({ id, ...mudanca }: { id: string } & Partial<Omit<Faixa, 'id'>>): number {
    return this.sala.mudarFaixa(id, mudanca)
  }

  tirarFaixa({ id }: { id: string }): number {
    return this.sala.tirarFaixa(id)
  }

  // ─── Tocar junto ───────────────────────────────────────────────────────────

  tocar({ de = 0, contagem = false }: { de?: number; contagem?: boolean }) {
    this.sala.tocar(Math.round(entre(de, 0, LIMITES.compassos * COMPASSO, 0)), contagem === true)
  }

  parar() {
    this.sala.parar()
  }

  repetir({ trecho }: { trecho: Trecho | null }) {
    this.sala.repetir(trecho)
  }
}

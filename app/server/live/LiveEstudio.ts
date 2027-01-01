import { LiveComponent, LiveError } from '@fluxstack/live'
import { type Exemplo, EXEMPLOS } from '@shared/estudio/exemplos'
import {
  COMPASSO,
  entre,
  type Faixa,
  limparMusica,
  limparNome,
  LIMITES,
  type Nota,
  SONS,
  type Dados,
  type Trecho,
} from '@shared/estudio/musica'
import { type Estudio, EstudioRoom, type Toque } from './rooms/EstudioRoom'

/** Uma sala só de quem recebeu o endereço, ou a aberta, em que qualquer um entra. */
const CODIGO = /^([a-z0-9]{12}|aberta)$/
const TROCA_MS = 1500

export class LiveEstudio extends LiveComponent<typeof LiveEstudio.defaultState> {
  static componentName = 'LiveEstudio'
  static publicActions = [
    'entrar',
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
  static defaultState = {
    codigo: '',
    estudio: null as Omit<Estudio, 'notas' | 'faixas'> | null,
    // Soltas, no primeiro nível: numa lista com `id`, só a nota que mudou viaja.
    notas: [] as Nota[],
    faixas: [] as Faixa[],
  }

  private sair?: () => void
  private cor = 1
  private ultimaTroca = 0

  private get sala() {
    if (!this.state.codigo) throw new LiveError('FORA', 'Entre numa sala primeiro.')
    return this.$room(EstudioRoom, this.state.codigo)
  }

  // ─── Gente ─────────────────────────────────────────────────────────────────

  async entrar({ codigo, nome, cor }: { codigo: string; nome: string; cor: number }) {
    if (!CODIGO.test(codigo)) throw new LiveError('CODIGO', 'Este endereço não é de uma sala.')
    const anterior = this.state.codigo
    if (anterior === codigo) return
    const sala = this.$room(EstudioRoom, codigo)
    const { rejected } = await sala.join()
    if (rejected) throw new LiveError('CHEIA', 'Esta sala está cheia.')
    this.sair?.()
    this.sair = sala.on('mudou', ({ campos }) => this.mostrar(sala.meta.estudio, campos))
    this.setState({ codigo })
    this.mostrar(sala.meta.estudio)
    this.apresentar({ nome, cor })
    if (anterior) await this.$room(EstudioRoom, anterior).leave()
  }

  private mostrar(tudo: Estudio, campos?: (keyof Estudio)[]) {
    const { notas, faixas, ...estudio } = tudo
    if (!campos || campos.includes('notas')) this.state.notas = notas
    if (!campos || campos.includes('faixas')) this.state.faixas = faixas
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
    if (!Array.isArray(sons) || !this.state.faixas.some(({ id }) => id === f)) return
    const limpos = sons
      .slice(0, 24)
      .map((som): [number, number] => [Math.round(entre(som?.[0], 0, 127, 60)), Math.round(entre(som?.[1], 0, 127, 0))])
    const toque: Toque = { quem: this.id, cor: this.cor, f, sons: limpos }
    this.sala.emit('toque', toque)
  }

  // ─── Música ────────────────────────────────────────────────────────────────

  editar({ por = [], tirar = [] }: { por?: Nota[]; tirar?: string[] }) {
    if (!Array.isArray(por) || !Array.isArray(tirar)) return
    if (!this.sala.editar(por, tirar)) throw new LiveError('CHEIA', `A música chegou a ${LIMITES.notas} notas.`)
  }

  ajustar(dados: Partial<Dados>) {
    this.sala.ajustar(dados)
  }

  /** Troca a música inteira: arquivo aberto, cópia que o navegador guardou ou `{ seIntacta }` ao voltar para a sala. */
  abrir({ musica, seIntacta = false }: { musica: unknown; seIntacta?: boolean }) {
    const { sala } = this
    if (seIntacta && !sala.meta.estudio.intacta) return
    this.umaPorVez()
    const limpa = limparMusica(musica)
    if (limpa.faixas.length === 0) throw new LiveError('VAZIA', 'Não há nenhuma faixa neste arquivo.')
    sala.abrir(limpa)
  }

  exemplo({ nome }: { nome: Exemplo }) {
    if (!Object.hasOwn(EXEMPLOS, nome)) return
    this.umaPorVez()
    this.sala.abrir(EXEMPLOS[nome]())
  }

  novaFaixa({ som }: { som: string }) {
    const conhecido = SONS.find(({ id }) => id === som)
    const id = conhecido ? this.sala.novaFaixa(conhecido.id) : null
    if (!id) throw new LiveError('FAIXAS', `Cabem até ${LIMITES.faixas} faixas.`)
    return id
  }

  mudarFaixa({ id, ...mudanca }: { id: string } & Partial<Omit<Faixa, 'id'>>) {
    this.sala.mudarFaixa(id, mudanca)
  }

  tirarFaixa({ id }: { id: string }) {
    this.sala.tirarFaixa(id)
  }

  // ─── Tocar junto ───────────────────────────────────────────────────────────

  tocar({ de = 0, contagem = false }: { de?: number; contagem?: boolean }) {
    this.sala.tocar(Math.round(entre(de, 0, LIMITES.compassos * COMPASSO, 0)), contagem === true)
  }

  parar() {
    this.sala.parar()
  }

  repetir({ trecho }: { trecho: Trecho | null }) {
    const fim = (this.state.estudio?.compassos ?? 0) * COMPASSO
    const de = Math.round(entre(trecho?.de, 0, fim, 0))
    const ate = Math.round(entre(trecho?.ate, 0, fim, 0))
    this.sala.repetir(trecho && ate - de >= COMPASSO / 4 ? { de, ate } : null)
  }

  private umaPorVez() {
    const agora = Date.now()
    if (agora - this.ultimaTroca < TROCA_MS)
      throw new LiveError('CALMA', 'Espere um instante para trocar a música de novo.')
    this.ultimaTroca = agora
  }
}

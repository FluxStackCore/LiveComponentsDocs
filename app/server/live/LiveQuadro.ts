import { LiveComponent, LiveError } from '@fluxstack/live'
import { QuadroRoom } from './rooms/QuadroRoom'

export class LiveQuadro extends LiveComponent<typeof LiveQuadro.defaultState> {
  static componentName = 'LiveQuadro'
  static publicActions = ['entrar', 'riscar', 'limpar'] as const // só isto pode ser chamado
  static updatableFields = [] as const // e nenhum campo pode ser escrito de fora
  static actionRateLimit = { maxCalls: 40, windowMs: 1000 }
  static defaultState = { codigo: '', quem: '', cor: 1 }

  private get sala() {
    return this.$room(QuadroRoom, this.state.codigo)
  }

  async entrar({ codigo, quem, cor }: { codigo: string; quem: string; cor: number }) {
    if (!/^[a-z0-9]{12}$/.test(codigo) || this.state.codigo) throw new LiveError('CODIGO', 'Este quadro não existe.')
    const { rejected } = await this.$room(QuadroRoom, codigo).join()
    if (rejected) throw new LiveError('CHEIO', 'Este quadro está cheio.')
    this.setState({ codigo, quem: String(quem).slice(0, 12), cor: [1, 2, 3, 4].includes(cor) ? cor : 1 })
  }

  /** O traço inteiro, a cada pedacinho desenhado. */
  riscar({ n, pontos }: { n: number; pontos: number[] }) {
    if (!this.state.codigo || !Number.isInteger(n) || !Array.isArray(pontos) || pontos.length > 400) return
    const { quem, cor } = this.state
    this.sala.riscar(`${this.id}-${n}`, { quem, cor, pontos: pontos.map((x) => Math.min(100, Math.max(0, +x || 0))) })
  }

  limpar() {
    if (this.state.codigo) this.sala.limpar()
  }
}

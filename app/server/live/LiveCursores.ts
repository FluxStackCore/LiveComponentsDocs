import { LiveComponent } from '@core/types/types'
import { CursoresRoom, type Cursor } from './rooms/CursoresRoom'

const entre0e100 = (valor: unknown) => Math.min(100, Math.max(0, Number(valor) || 0))

export class LiveCursores extends LiveComponent<typeof LiveCursores.defaultState> {
  static componentName = 'LiveCursores'
  static publicActions = ['mover'] as const
  static updatableFields = [] as const
  static actionRateLimit = { maxCalls: 40, windowMs: 1000 }
  static defaultState = { outros: {} as Record<string, Cursor> }

  private cor = 1 + Math.floor(Math.random() * 4)

  protected override async onMount() {
    const sala = this.$room(CursoresRoom, 'docs')
    sala.on('moveu', ({ id, cursor }) => {
      if (id !== this.id) this.state.outros = { ...this.state.outros, [id]: cursor }
    })
    sala.on('saiu', ({ id }) => {
      const { [id]: _quemSaiu, ...resto } = this.state.outros
      this.state.outros = resto
    })
    const { rejected } = await sala.join()
    if (!rejected) this.state.outros = sala.state.cursores
  }

  mover({ x, y }: { x: number; y: number }) {
    this.$room(CursoresRoom, 'docs').mover(this.id, { x: entre0e100(x), y: entre0e100(y), cor: this.cor })
  }
}

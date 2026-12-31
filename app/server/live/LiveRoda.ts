import { LiveComponent } from '@core/types/types'

const CASA = /^[0-3]-(\d|1[0-5])$/

export class LiveRoda extends LiveComponent<typeof LiveRoda.defaultState> {
  static componentName = 'LiveRoda'
  static singleton = true // uma só, para todo mundo
  static publicActions = ['tocar', 'recomecar'] as const // só isto pode ser chamado
  static updatableFields = [] as const // e nenhum campo pode ser escrito de fora
  static actionRateLimit = { maxCalls: 20, windowMs: 1000 }
  static defaultState = {
    pessoas: 1,
    // linha-tempo: a cor de quem tocou. Um teleco-teco, para a roda não começar em silêncio.
    casas: {
      ...{ '0-4': 3, '0-12': 3, '1-0': 2, '1-4': 2, '1-8': 2, '1-12': 2, '2-0': 1, '2-2': 1, '2-4': 1 },
      ...{ '2-5': 1, '2-7': 1, '2-9': 1, '2-11': 1, '2-12': 1, '2-14': 1, '3-0': 4, '3-6': 4, '3-10': 4 },
    } as Record<string, number>,
  }

  private cores = new Map<string, number>()

  tocar(casa: string, quem?: { connectionId?: string | undefined }) {
    if (!CASA.test(casa)) return
    const cor = this.state.casas[casa] ? 0 : this.corDe(quem?.connectionId)
    this.state.casas = { ...this.state.casas, [casa]: cor } // só a casa que mudou viaja
  }

  recomecar() {
    const vazias = Object.fromEntries(Object.keys(this.state.casas).map((casa) => [casa, 0]))
    this.state.casas = { ...vazias, ...LiveRoda.defaultState.casas }
  }

  protected override onClientJoin(_id: string, quantas: number) {
    this.state.pessoas = quantas
  }

  protected override onClientLeave(id: string, quantas: number) {
    this.cores.delete(id)
    this.state.pessoas = quantas
  }

  private corDe(id = '') {
    if (!this.cores.has(id)) this.cores.set(id, (this.cores.size % 4) + 1)
    return this.cores.get(id) ?? 1
  }
}

import { LiveComponent } from '@core/types/types'

export class LiveContador extends LiveComponent<typeof LiveContador.defaultState> {
  static componentName = 'LiveContador'
  static publicActions = ['somar', 'zerar'] as const
  static updatableFields = [] as const
  static defaultState = { total: 0 }

  somar() {
    this.state.total++
  }

  zerar() {
    this.state.total = 0
  }
}

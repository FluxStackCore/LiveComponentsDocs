import { LiveComponent } from '@core/types/types'

export class LiveFicha extends LiveComponent<typeof LiveFicha.defaultState> {
  static componentName = 'LiveFicha'
  static publicActions = [] as const
  static updatableFields = ['nome'] as const // o $field só grava o que está aqui
  static defaultState = { nome: '' }

  protected override onStateChange({ nome }: Partial<typeof LiveFicha.defaultState>) {
    const limpo = nome?.trim().replace(/\s+/g, ' ').slice(0, 40)
    if (limpo !== undefined && limpo !== nome) this.state.nome = limpo
  }
}

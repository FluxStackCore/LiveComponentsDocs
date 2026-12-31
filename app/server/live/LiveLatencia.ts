import { LiveComponent } from '@core/types/types'

export class LiveLatencia extends LiveComponent<typeof LiveLatencia.defaultState> {
  static componentName = 'LiveLatencia'
  static publicActions = ['eco'] as const
  static updatableFields = [] as const
  static actionRateLimit = { maxCalls: 10, windowMs: 1000 }
  static defaultState = {}

  eco() {}
}

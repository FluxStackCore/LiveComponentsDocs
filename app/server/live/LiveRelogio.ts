import { LiveComponent } from '@core/types/types'

const FUSOS = ['America/Sao_Paulo', 'America/New_York', 'Europe/Lisbon', 'Asia/Tokyo']

export class LiveRelogio extends LiveComponent<typeof LiveRelogio.defaultState> {
  static componentName = 'LiveRelogio'
  static publicActions = ['alternar', 'mudarFuso'] as const
  static updatableFields = [] as const
  static defaultState = { hora: '--:--:--', fuso: 'America/Sao_Paulo', andando: true }

  private relogio?: ReturnType<typeof setInterval>

  protected override onMount() {
    this.marcar()
    this.relogio = setInterval(() => this.state.andando && this.marcar(), 1000)
  }

  protected override onDestroy() {
    clearInterval(this.relogio)
  }

  alternar() {
    this.state.andando = !this.state.andando
  }

  mudarFuso(fuso: string) {
    if (!FUSOS.includes(fuso)) return
    this.state.fuso = fuso
    this.marcar()
  }

  private marcar() {
    this.state.hora = new Date().toLocaleTimeString('pt-BR', { timeZone: this.state.fuso })
  }
}

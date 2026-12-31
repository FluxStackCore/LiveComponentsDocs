// LiveClock - Relogio server-side que atualiza automaticamente via setInterval

import { LiveComponent, type FluxStackWebSocket } from '@core/types/types'

// Componente Cliente (Ctrl+Click para navegar)
import type { ClockDemo as _Client } from '@client/src/live/ClockDemo'

export class LiveClock extends LiveComponent<typeof LiveClock.defaultState> {
  static componentName = 'LiveClock'
  static publicActions = ['toggleTicking', 'setTimezone'] as const
  static updatableFields = []
  static defaultState = {
    time: '',
    date: '',
    timestamp: 0,
    timezone: 'America/Sao_Paulo',
    ticking: true,
  }

  private interval: ReturnType<typeof setInterval> | null = null

  constructor(
    initialState: Partial<typeof LiveClock.defaultState> = {},
    ws: FluxStackWebSocket,
    options?: { room?: string; userId?: string }
  ) {
    super(initialState, ws, options)
    this.tick()
    this.startTicking()
  }

  private tick() {
    const now = new Date()
    const tz = this.state.timezone

    this.setState({
      time: now.toLocaleTimeString('pt-BR', { timeZone: tz, hour12: false }),
      date: now.toLocaleDateString('pt-BR', {
        timeZone: tz,
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }),
      timestamp: now.getTime(),
    })
  }

  private startTicking() {
    this.stopTicking()
    this.interval = setInterval(() => {
      if (this.state.ticking) {
        this.tick()
      }
    }, 1000)
  }

  private stopTicking() {
    if (this.interval) {
      clearInterval(this.interval)
      this.interval = null
    }
  }

  async toggleTicking() {
    this.setState({ ticking: !this.state.ticking })
    if (this.state.ticking) {
      this.tick()
    }
    return { success: true, ticking: this.state.ticking }
  }

  async setTimezone(payload: { timezone: string }) {
    this.setState({ timezone: payload.timezone })
    this.tick()
    return { success: true, timezone: payload.timezone }
  }

  destroy() {
    this.stopTicking()
    super.destroy()
  }
}

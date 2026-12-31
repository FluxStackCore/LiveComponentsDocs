// LiveCursors - Ponteiros de mouse compartilhados em tempo real

import { LiveComponent, type FluxStackWebSocket } from '@core/types/types'

// Componente Cliente (Ctrl+Click para navegar)
import type { CursorsDemo as _Client } from '@client/src/live/CursorsDemo'

const clamp = (value: unknown) => Math.min(100, Math.max(0, Number(value) || 0))

interface CursorData {
  x: number
  y: number
  color: string
  name: string
}

export class LiveCursors extends LiveComponent<typeof LiveCursors.defaultState> {
  static componentName = 'LiveCursors'
  static publicActions = ['move'] as const
  static updatableFields = []
  static actionRateLimit = { maxCalls: 40, windowMs: 1000 }
  static defaultState = {
    cursors: {} as Record<string, CursorData>,
    myId: '' as string,
    myColor: '' as string,
    myName: '' as string,
  }
  protected roomType = 'cursors'

  private static COLORS = [
    '#f43f5e', '#8b5cf6', '#3b82f6', '#10b981',
    '#f59e0b', '#ec4899', '#06b6d4', '#84cc16',
    '#e879f9', '#fb923c', '#2dd4bf', '#a78bfa',
  ]

  private static NAMES = [
    'Cursor A', 'Cursor B', 'Cursor C', 'Cursor D',
    'Cursor E', 'Cursor F', 'Cursor G', 'Cursor H',
  ]

  constructor(
    initialState: Partial<typeof LiveCursors.defaultState> = {},
    ws: FluxStackWebSocket,
    options?: { room?: string; userId?: string }
  ) {
    super(initialState, ws, options)

    const myId = this.userId || `user-${Math.random().toString(36).slice(2, 8)}`
    const color = LiveCursors.COLORS[Math.floor(Math.random() * LiveCursors.COLORS.length)] ?? ''
    const name = LiveCursors.NAMES[Math.floor(Math.random() * LiveCursors.NAMES.length)] ?? ''

    this.setState({ myId: myId, myColor: color, myName: name })

    // Escuta movimento de OUTROS usuarios
    this.onRoomEvent<{ userId: string; x: number; y: number; color: string; name: string }>('CURSOR_MOVE', (data) => {
      const cursors = { ...this.state.cursors }
      cursors[data.userId] = { x: data.x, y: data.y, color: data.color, name: data.name }
      this.setState({ cursors })
    })

    // Escuta saida de usuarios
    this.onRoomEvent<{ userId: string }>('CURSOR_LEAVE', (data) => {
      const cursors = { ...this.state.cursors }
      delete cursors[data.userId]
      this.setState({ cursors })
    })
  }

  async move(payload: { x: number; y: number }) {
    this.emitRoomEvent('CURSOR_MOVE', {
      userId: this.state.myId,
      x: clamp(payload.x),
      y: clamp(payload.y),
      color: this.state.myColor,
      name: this.state.myName,
    })
    return { success: true }
  }

  destroy() {
    this.emitRoomEvent('CURSOR_LEAVE', { userId: this.state.myId })
    super.destroy()
  }
}

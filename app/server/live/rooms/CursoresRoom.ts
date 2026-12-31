import { LiveRoom } from '@fluxstack/live'

export interface Cursor {
  x: number
  y: number
  cor: number
}

interface Eventos {
  moveu: { id: string; cursor: Cursor }
  saiu: { id: string }
}

export class CursoresRoom extends LiveRoom<{ cursores: Record<string, Cursor> }, Record<string, never>, Eventos> {
  static roomName = 'cursores'
  static defaultState = { cursores: {} as Record<string, Cursor> }
  static defaultMeta = {}
  static $options = { maxMembers: 60 }

  mover(id: string, cursor: Cursor) {
    this.setState({ cursores: { ...this.state.cursores, [id]: cursor } })
    this.emit('moveu', { id, cursor })
  }

  onLeave({ componentId }: { componentId: string }) {
    const { [componentId]: _quemSaiu, ...resto } = this.state.cursores
    this.setState({ cursores: resto })
    this.emit('saiu', { id: componentId })
  }
}

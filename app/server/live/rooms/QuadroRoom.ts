import { LiveRoom } from '@fluxstack/live'

/** `pontos` é x, y, x, y… em porcentagem da largura do quadro. */
export interface Traco {
  quem: string
  cor: number
  pontos: number[]
}

const TRACOS = 300

/** Um quadro para cada visita: só entra quem recebeu o código. O estado da sala vai sozinho para todas as telas. */
export class QuadroRoom extends LiveRoom<{ tracos: Record<string, Traco> }> {
  static roomName = 'quadro'
  static defaultState = { tracos: {} as Record<string, Traco> }
  static $options = { maxMembers: 12 }

  riscar(id: string, traco: Traco) {
    const { tracos } = this.state
    if (!tracos[id] && Object.keys(tracos).length >= TRACOS) return
    this.setState({ tracos: { ...tracos, [id]: traco } }) // só o traço que mudou viaja
  }

  limpar() {
    this.setState({ tracos: {} })
  }
}

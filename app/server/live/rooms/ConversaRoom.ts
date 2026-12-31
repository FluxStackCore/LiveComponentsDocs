import { LiveRoom } from '@fluxstack/live'

export interface Mensagem {
  id: number
  quem: string
  texto: string
}

const GUARDADAS = 50

export class ConversaRoom extends LiveRoom<{ mensagens: Mensagem[] }, { proxima: number }, { nova: Mensagem }> {
  static roomName = 'conversa'
  static defaultState = { mensagens: [] as Mensagem[] }
  static defaultMeta = { proxima: 1 }
  static $options = { maxMembers: 20 }

  dizer(quem: string, texto: string) {
    const mensagem = { id: this.meta.proxima++, quem, texto }
    this.setState({ mensagens: [...this.state.mensagens, mensagem].slice(-GUARDADAS) })
    this.emit('nova', mensagem)
  }
}

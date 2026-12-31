import { LiveComponent, LiveError } from '@fluxstack/live'
import { ConversaRoom, type Mensagem } from './rooms/ConversaRoom'

const CODIGO = /^[a-z0-9]{12}$/

export class LiveConversa extends LiveComponent<typeof LiveConversa.defaultState> {
  static componentName = 'LiveConversa'
  static publicActions = ['entrar', 'dizer'] as const
  static updatableFields = [] as const
  static actionRateLimit = { maxCalls: 5, windowMs: 5000 }
  static defaultState = { codigo: '', quem: '', mensagens: [] as Mensagem[] }

  private parar?: () => void

  /** Cada visitante começa numa conversa só sua. Só entra nela quem receber o código. */
  protected override async onMount() {
    this.state.quem = `Pessoa ${1 + Math.floor(Math.random() * 99)}`
    await this.entrar({ codigo: crypto.randomUUID().replaceAll('-', '').slice(0, 12) })
  }

  async entrar({ codigo }: { codigo: string }) {
    if (!CODIGO.test(codigo)) throw new LiveError('CODIGO', 'Este código não é de uma conversa.')
    const sala = this.$room(ConversaRoom, codigo)
    const { rejected } = await sala.join()
    if (rejected) throw new LiveError('CHEIA', 'Esta conversa está cheia.')
    const anterior = this.state.codigo
    this.parar?.()
    this.parar = sala.on('nova', (mensagem) => {
      this.state.mensagens = [...this.state.mensagens, mensagem].slice(-50)
    })
    this.setState({ codigo, mensagens: sala.state.mensagens })
    if (anterior && anterior !== codigo) await this.$room(ConversaRoom, anterior).leave()
  }

  dizer({ texto }: { texto: string }) {
    const limpo = String(texto).trim().slice(0, 200)
    if (limpo) this.$room(ConversaRoom, this.state.codigo).dizer(this.state.quem, limpo)
  }
}

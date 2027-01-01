---
titulo: Salas
descricao: Juntar quem está no mesmo lugar, e saber quem está lá: cursores, chat, partida, documento.
---

Uma **sala** junta componentes que se interessam pela mesma coisa. Tem estado próprio, métodos, e decide quem entra.

## Cursores ao vivo

Passe o mouse no quadro. Todo mundo que está nesta página vê:

[demo:cursores]

### A sala

```ts app/server/live/rooms/CursoresRoom.ts
import { LiveRoom } from '@fluxstack/live'

export interface Cursor {
  x: number
  y: number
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
```

Os três tipos em `LiveRoom<...>` são o estado, os dados que nunca saem do servidor (`meta`) e os eventos. O arquivo em `app/server/live/rooms/` basta: a sala é achada sozinha.

### O componente

```ts app/server/live/LiveCursores.ts
import { LiveComponent } from '@core/types/types'
import { CursoresRoom, type Cursor } from './rooms/CursoresRoom'

const entre0e100 = (valor: unknown) => Math.min(100, Math.max(0, Number(valor) || 0))

export class LiveCursores extends LiveComponent<typeof LiveCursores.defaultState> {
  static componentName = 'LiveCursores'
  static publicActions = ['mover'] as const
  static updatableFields = [] as const
  static actionRateLimit = { maxCalls: 40, windowMs: 1000 }
  static defaultState = { outros: {} as Record<string, Cursor> }

  protected override async onMount() {
    const sala = this.$room(CursoresRoom, 'inicio')
    sala.on('moveu', ({ id, cursor }) => {
      if (id !== this.id) this.state.outros = { ...this.state.outros, [id]: cursor }
    })
    sala.on('saiu', ({ id }) => {
      const { [id]: _quemSaiu, ...resto } = this.state.outros
      this.state.outros = resto
    })
    const { rejected } = await sala.join()
    if (!rejected) this.state.outros = sala.state.cursores
  }

  mover({ x, y }: { x: number; y: number }) {
    this.$room(CursoresRoom, 'inicio').mover(this.id, { x: entre0e100(x), y: entre0e100(y) })
  }
}
```

`this.$room(CursoresRoom, 'inicio')` é a sala chamada `inicio`. Outro nome é outra sala, com o seu próprio estado. Para um documento, use o id dele.

### A tela

```tsx app/client/src/live/Cursores.tsx
'use client'
import { useRef, type PointerEvent } from 'react'
import { Live } from '@/core/client'
import { LiveCursores } from '@server/live/LiveCursores'

export function Cursores() {
  const live = Live.use(LiveCursores, { persistState: false })
  const ultimo = useRef(0)

  function aoMover({ currentTarget, clientX, clientY, timeStamp }: PointerEvent) {
    if (!live.$ready || timeStamp - ultimo.current < 40) return
    ultimo.current = timeStamp
    const { left, top, width, height } = currentTarget.getBoundingClientRect()
    live.mover({ x: ((clientX - left) / width) * 100, y: ((clientY - top) / height) * 100 }).catch(() => {})
  }

  return (
    <div onPointerMove={aoMover} style={{ position: 'relative', height: 300 }}>
      {Object.entries(live.$state.outros).map(([id, { x, y }]) => (
        <span key={id} style={{ position: 'absolute', left: `${x}%`, top: `${y}%` }}>
          ➤
        </span>
      ))}
    </div>
  )
}
```

O navegador manda no máximo 25 posições por segundo. `persistState: false` evita guardar cursores para a próxima visita.

## Uma conversa

[demo:conversa]

Aqui cada visitante ganha uma sala própria, com um código sorteado, e só entra quem recebe o convite. A sala guarda as últimas mensagens para quem chega depois:

```ts app/server/live/rooms/ConversaRoom.ts
import { LiveRoom } from '@fluxstack/live'

export interface Mensagem {
  id: number
  quem: string
  texto: string
}

interface Pessoa {
  nome: string
  digitando: boolean
}

const GUARDADAS = 50

export class ConversaRoom extends LiveRoom<{ mensagens: Mensagem[] }, { proxima: number }, { nova: Mensagem }, Pessoa> {
  static roomName = 'conversa'
  static presence = true // guarda quem está na sala
  static defaultState = { mensagens: [] as Mensagem[] }
  static defaultMeta = { proxima: 1 }
  static $options = { maxMembers: 20 }

  dizer(quem: string, texto: string) {
    const mensagem = { id: this.meta.proxima++, quem, texto }
    this.setState({ mensagens: [...this.state.mensagens, mensagem].slice(-GUARDADAS) })
    this.emit('nova', mensagem)
  }
}
```

O componente sorteia o código, entra na sala e repassa o que chega:

```ts app/server/live/LiveConversa.ts
import { LiveComponent, LiveError } from '@fluxstack/live'
import { ConversaRoom, type Mensagem } from './rooms/ConversaRoom'

const CODIGO = /^[a-z0-9]{12}$/
/** Sem tecla nova por este tempo, a pessoa parou de digitar. */
const DIGITANDO_MS = 4000

export class LiveConversa extends LiveComponent<typeof LiveConversa.defaultState> {
  static componentName = 'LiveConversa'
  static publicActions = ['entrar', 'dizer', 'digitando'] as const
  static updatableFields = [] as const
  static actionRateLimit = { maxCalls: 5, windowMs: 5000, perAction: true }
  static defaultState = { codigo: '', quem: '', mensagens: [] as Mensagem[] }

  private parar?: () => void
  private pausa?: ReturnType<typeof setTimeout>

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
    sala.presence.set({ nome: this.state.quem })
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
    this.digita(false)
  }

  digitando() {
    this.digita(true)
  }

  protected override onDestroy() {
    clearTimeout(this.pausa)
  }

  private digita(digitando: boolean) {
    clearTimeout(this.pausa)
    this.$room(ConversaRoom, this.state.codigo).presence.set({ digitando })
    if (digitando) this.pausa = setTimeout(() => this.digita(false), DIGITANDO_MS)
  }
}
```

> [!ATENCAO]
> Um chat aberto a desconhecidos precisa de mais que isto: login, denúncia e alguém para moderar. Limite sempre o tamanho do texto e a frequência.

## Quem está na sala

Na conversa acima, abra o convite em outra janela e escreva: os nomes e o "está digitando" vêm da **presença**. Basta `static presence = true` na sala. O quarto tipo de `LiveRoom` diz o que cada pessoa mostra às outras.

No componente, escreva quem é a pessoa depois de entrar:

```ts app/server/live/LiveReuniao.ts
import { LiveComponent } from '@core/types/types'
import { ConversaRoom } from './rooms/ConversaRoom'

export class LiveReuniao extends LiveComponent<typeof LiveReuniao.defaultState> {
  static componentName = 'LiveReuniao'
  static publicActions = ['digitando'] as const
  static updatableFields = [] as const
  static mountFields = ['codigo'] as const
  static defaultState = { codigo: '' }

  private pausa?: ReturnType<typeof setTimeout>

  protected override async onMount() {
    const sala = this.$room(ConversaRoom, this.state.codigo)
    const { rejected } = await sala.join()
    if (!rejected) sala.presence.set({ nome: String(this.$auth.session?.name ?? 'Visitante') })
  }

  digitando() {
    const { presence } = this.$room(ConversaRoom, this.state.codigo)
    presence.set({ digitando: true })
    clearTimeout(this.pausa)
    this.pausa = setTimeout(() => presence.set({ digitando: false }), 4000)
  }

  protected override onDestroy() {
    clearTimeout(this.pausa)
  }
}
```

Na tela, a lista se atualiza sozinha quando alguém entra, sai ou muda:

```tsx app/client/src/live/Reuniao.tsx
'use client'
import { Live } from '@/core/client'
import { LiveReuniao } from '@server/live/LiveReuniao'
import type { ConversaRoom } from '@server/live/rooms/ConversaRoom'

export function Reuniao({ codigo }: { codigo: string }) {
  const live = Live.use(LiveReuniao, { initialState: { codigo } })
  const pessoas = live.$room<ConversaRoom>(`conversa:${codigo}`).presence
  return (
    <div>
      <ul>
        {pessoas.map(({ id, nome, digitando, me }) => (
          <li key={id}>
            {nome} {me ? '(você)' : digitando && 'está digitando…'}
          </li>
        ))}
      </ul>
      <input aria-label="Mensagem" disabled={!live.$ready} onChange={() => void live.digitando()} />
    </div>
  )
}
```

O nome da sala na tela é `roomName:id`, como `conversa:abc`.

- **É uma entrada por pessoa**, e não por aba: quem entrou na conta e tem três abas aparece uma vez, com `tabs: 3`. Sem login, cada aba é uma pessoa.
- **Uma queda de até 5 segundos** não aparece para ninguém. Mude com `static presence = { graceMs: 10_000 }`.
- **Só quem está na sala recebe a lista**, mas recebe tudo. Não ponha e-mail ali. São até 2 KB por pessoa.
- **Nada é guardado.** Saiu, some. O que uma aba escreveu vai embora com ela.

## Quem recebe um aviso

| Quem chama | Quem recebe |
| --- | --- |
| `this.emit(...)`, dentro da sala | Todos os membros |
| `this.$room(...).emit(...)`, no componente | Todos, **menos** quem chamou |
| `this.$room(...).emit(evento, dado, { includeSelf: true })` | Todos |

## Recusar uma entrada

`onJoin` devolvendo `false` recusa. O que vai em `join(...)` chega em `payload`. Vem do navegador, então confira:

```ts app/server/live/rooms/ReuniaoRoom.ts
import { LiveRoom, type RoomJoinContext } from '@fluxstack/live'

export class ReuniaoRoom extends LiveRoom<{ pessoas: number }, { senha: string }> {
  static roomName = 'reuniao'
  static defaultState = { pessoas: 0 }
  static defaultMeta = { senha: 'troque-esta' }

  onJoin({ payload }: RoomJoinContext) {
    if (payload !== this.meta.senha) return false
    this.setState({ pessoas: this.state.pessoas + 1 })
  }

  onLeave() {
    this.setState({ pessoas: this.state.pessoas - 1 })
  }
}
```

No componente: `const { rejected } = await this.$room(ReuniaoRoom, id).join(senha)`.

## O que lembrar

- O estado da sala some quando ela esvazia por alguns minutos ou o servidor reinicia. Grave o que importa.
- Depois de uma queda, o componente entra de novo sozinho **se** o `join` estiver em `onMount`.
- Para contar pessoas, use a [presença](#quem-esta-na-sala). Contar entradas em `onJoin` conta abas.

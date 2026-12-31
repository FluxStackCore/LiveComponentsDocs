---
titulo: Salas
descricao: Juntar quem está no mesmo lugar: cursores, chat, partida, documento.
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
```

O componente que a usa está [no repositório deste site](https://github.com/FluxStackCore/LiveComponentsDocs/blob/main/app/server/live/LiveConversa.ts).

> [!ATENCAO]
> Um chat aberto a desconhecidos precisa de mais que isto: login, denúncia e alguém para moderar. Limite sempre o tamanho do texto e a frequência.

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
- Conte pessoas na sala, em `onJoin` e `onLeave`, e nunca no componente: cada aba tem o seu.

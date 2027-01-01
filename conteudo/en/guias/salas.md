---
titulo: Rooms
descricao: Bring together people who are in the same place, and know who is there: cursors, chat, a match, a document.
---

A **room** brings together components that care about the same thing. It has its own state, methods, and decides who gets in.

## Live cursors

Move the mouse over the board. Everyone on this page sees it:

[demo:cursores]

### The room

```ts app/server/live/rooms/CursorsRoom.ts
import { LiveRoom } from '@fluxstack/live'

export interface Cursor {
  x: number
  y: number
}

interface Events {
  moved: { id: string; cursor: Cursor }
  left: { id: string }
}

export class CursorsRoom extends LiveRoom<{ cursors: Record<string, Cursor> }, Record<string, never>, Events> {
  static roomName = 'cursors'
  static defaultState = { cursors: {} as Record<string, Cursor> }
  static defaultMeta = {}
  static $options = { maxMembers: 60 }

  move(id: string, cursor: Cursor) {
    this.setState({ cursors: { ...this.state.cursors, [id]: cursor } })
    this.emit('moved', { id, cursor })
  }

  onLeave({ componentId }: { componentId: string }) {
    const { [componentId]: _whoLeft, ...rest } = this.state.cursors
    this.setState({ cursors: rest })
    this.emit('left', { id: componentId })
  }
}
```

The three types in `LiveRoom<...>` are the state, the data that never leaves the server (`meta`) and the events. The file in `app/server/live/rooms/` is enough: the room is found automatically.

### The component

```ts app/server/live/LiveCursors.ts
import { LiveComponent } from '@core/types/types'
import { type Cursor, CursorsRoom } from './rooms/CursorsRoom'

const between0and100 = (value: unknown) => Math.min(100, Math.max(0, Number(value) || 0))

export class LiveCursors extends LiveComponent<typeof LiveCursors.defaultState> {
  static componentName = 'LiveCursors'
  static publicActions = ['move'] as const
  static updatableFields = [] as const
  static actionRateLimit = { maxCalls: 40, windowMs: 1000 }
  static defaultState = { others: {} as Record<string, Cursor> }

  protected override async onMount() {
    const room = this.$room(CursorsRoom, 'home')
    room.on('moved', ({ id, cursor }) => {
      if (id !== this.id) this.state.others = { ...this.state.others, [id]: cursor }
    })
    room.on('left', ({ id }) => {
      const { [id]: _whoLeft, ...rest } = this.state.others
      this.state.others = rest
    })
    const { rejected } = await room.join()
    if (!rejected) this.state.others = room.state.cursors
  }

  move({ x, y }: { x: number; y: number }) {
    this.$room(CursorsRoom, 'home').move(this.id, { x: between0and100(x), y: between0and100(y) })
  }
}
```

`this.$room(CursorsRoom, 'home')` is the room called `home`. Another name is another room, with its own state. For a document, use its id.

### The screen

```tsx app/client/src/live/Cursors.tsx
'use client'
import { useRef, type PointerEvent } from 'react'
import { Live } from '@/core/client'
import { LiveCursors } from '@server/live/LiveCursors'

export function Cursors() {
  const live = Live.use(LiveCursors, { persistState: false })
  const last = useRef(0)

  function onMove({ currentTarget, clientX, clientY, timeStamp }: PointerEvent) {
    if (!live.$ready || timeStamp - last.current < 40) return
    last.current = timeStamp
    const { left, top, width, height } = currentTarget.getBoundingClientRect()
    live.move({ x: ((clientX - left) / width) * 100, y: ((clientY - top) / height) * 100 }).catch(() => {})
  }

  return (
    <div onPointerMove={onMove} style={{ position: 'relative', height: 300 }}>
      {Object.entries(live.$state.others).map(([id, { x, y }]) => (
        <span key={id} style={{ position: 'absolute', left: `${x}%`, top: `${y}%` }}>
          ➤
        </span>
      ))}
    </div>
  )
}
```

The browser sends at most 25 positions per second. `persistState: false` avoids keeping cursors for the next visit.

## A conversation

[demo:conversa]

Here each visitor gets a room of their own, with a random code, and only people who receive the invitation get in. The room keeps the latest messages for those who arrive later:

```ts app/server/live/rooms/ConversationRoom.ts
import { LiveRoom } from '@fluxstack/live'

export interface Message {
  id: number
  who: string
  text: string
}

interface Person {
  name: string
  typing: boolean
}

const KEPT = 50

export class ConversationRoom extends LiveRoom<{ messages: Message[] }, { next: number }, { posted: Message }, Person> {
  static roomName = 'conversation'
  static presence = true // keeps track of who is in the room
  static defaultState = { messages: [] as Message[] }
  static defaultMeta = { next: 1 }
  static $options = { maxMembers: 20 }

  say(who: string, text: string) {
    const message = { id: this.meta.next++, who, text }
    this.setState({ messages: [...this.state.messages, message].slice(-KEPT) })
    this.emit('posted', message)
  }
}
```

The component generates the code, joins the room and passes on what arrives:

```ts app/server/live/LiveConversation.ts
import { LiveComponent, LiveError } from '@fluxstack/live'
import { ConversationRoom, type Message } from './rooms/ConversationRoom'

const CODE = /^[a-z0-9]{12}$/
/** With no new key for this long, the person has stopped typing. */
const TYPING_MS = 4000

export class LiveConversation extends LiveComponent<typeof LiveConversation.defaultState> {
  static componentName = 'LiveConversation'
  static publicActions = ['enter', 'say', 'typing'] as const
  static updatableFields = [] as const
  static actionRateLimit = { maxCalls: 5, windowMs: 5000, perAction: true }
  static defaultState = { code: '', who: '', messages: [] as Message[] }

  private stop?: () => void
  private pause?: ReturnType<typeof setTimeout>

  /** Each visitor starts in a conversation of their own. Only people who receive the code get in. */
  protected override async onMount() {
    this.state.who = `Person ${1 + Math.floor(Math.random() * 99)}`
    await this.enter({ code: crypto.randomUUID().replaceAll('-', '').slice(0, 12) })
  }

  async enter({ code }: { code: string }) {
    if (!CODE.test(code)) throw new LiveError('CODE', 'This code does not belong to a conversation.')
    const room = this.$room(ConversationRoom, code)
    const { rejected } = await room.join()
    if (rejected) throw new LiveError('FULL', 'This conversation is full.')
    room.presence.set({ name: this.state.who })
    const previous = this.state.code
    this.stop?.()
    this.stop = room.on('posted', (message) => {
      this.state.messages = [...this.state.messages, message].slice(-50)
    })
    this.setState({ code, messages: room.state.messages })
    if (previous && previous !== code) await this.$room(ConversationRoom, previous).leave()
  }

  say({ text }: { text: string }) {
    const clean = String(text).trim().slice(0, 200)
    if (clean) this.$room(ConversationRoom, this.state.code).say(this.state.who, clean)
    this.setTyping(false)
  }

  typing() {
    this.setTyping(true)
  }

  protected override onDestroy() {
    clearTimeout(this.pause)
  }

  private setTyping(typing: boolean) {
    clearTimeout(this.pause)
    this.$room(ConversationRoom, this.state.code).presence.set({ typing })
    if (typing) this.pause = setTimeout(() => this.setTyping(false), TYPING_MS)
  }
}
```

> [!ATENCAO]
> A chat open to strangers needs more than this: sign-in, a way to report, and someone to moderate. Always limit the length of the text and how often it can be sent.

## Who is in the room

In the conversation above, open the invitation in another window and type: the names and the "is typing" come from **presence**. All it takes is `static presence = true` in the room. The fourth type of `LiveRoom` says what each person shows the others.

In the component, write who the person is after joining:

```ts app/server/live/LiveMeeting.ts
import { LiveComponent } from '@core/types/types'
import { ConversationRoom } from './rooms/ConversationRoom'

export class LiveMeeting extends LiveComponent<typeof LiveMeeting.defaultState> {
  static componentName = 'LiveMeeting'
  static publicActions = ['typing'] as const
  static updatableFields = [] as const
  static mountFields = ['code'] as const
  static defaultState = { code: '' }

  private pause?: ReturnType<typeof setTimeout>

  protected override async onMount() {
    const room = this.$room(ConversationRoom, this.state.code)
    const { rejected } = await room.join()
    if (!rejected) room.presence.set({ name: String(this.$auth.session?.name ?? 'Visitor') })
  }

  typing() {
    const { presence } = this.$room(ConversationRoom, this.state.code)
    presence.set({ typing: true })
    clearTimeout(this.pause)
    this.pause = setTimeout(() => presence.set({ typing: false }), 4000)
  }

  protected override onDestroy() {
    clearTimeout(this.pause)
  }
}
```

On the screen, the list updates itself when someone joins, leaves or changes:

```tsx app/client/src/live/Meeting.tsx
'use client'
import { Live } from '@/core/client'
import { LiveMeeting } from '@server/live/LiveMeeting'
import type { ConversationRoom } from '@server/live/rooms/ConversationRoom'

export function Meeting({ code }: { code: string }) {
  const live = Live.use(LiveMeeting, { initialState: { code } })
  const people = live.$room<ConversationRoom>(`conversation:${code}`).presence
  return (
    <div>
      <ul>
        {people.map(({ id, name, typing, me }) => (
          <li key={id}>
            {name} {me ? '(you)' : typing && 'is typing…'}
          </li>
        ))}
      </ul>
      <input aria-label="Message" disabled={!live.$ready} onChange={() => void live.typing()} />
    </div>
  )
}
```

The name of the room on the screen is `roomName:id`, such as `conversation:abc`.

- **There is one entry per person**, not per tab: someone signed in with three tabs shows up once, with `tabs: 3`. Without sign-in, each tab is a person.
- **A drop of up to 5 seconds** is not shown to anyone. Change it with `static presence = { graceMs: 10_000 }`.
- **Only people in the room receive the list**, but they receive all of it. Do not put e-mails there. The limit is 2 KB per person.
- **Nothing is stored.** Once someone leaves, it is gone. What a tab wrote goes away with it.

## Who receives an event

| Who calls | Who receives |
| --- | --- |
| `this.emit(...)`, inside the room | Every member |
| `this.$room(...).emit(...)`, in the component | Everyone **except** whoever called it |
| `this.$room(...).emit(event, data, { includeSelf: true })` | Everyone |

## Refuse someone

`onJoin` returning `false` refuses. What goes in `join(...)` arrives in `payload`. It comes from the browser, so check it:

```ts app/server/live/rooms/MeetingRoom.ts
import { LiveRoom, type RoomJoinContext } from '@fluxstack/live'

export class MeetingRoom extends LiveRoom<{ people: number }, { password: string }> {
  static roomName = 'meeting'
  static defaultState = { people: 0 }
  static defaultMeta = { password: 'change-this' }

  onJoin({ payload }: RoomJoinContext) {
    if (payload !== this.meta.password) return false
    this.setState({ people: this.state.people + 1 })
  }

  onLeave() {
    this.setState({ people: this.state.people - 1 })
  }
}
```

In the component: `const { rejected } = await this.$room(MeetingRoom, id).join(password)`.

## What to remember

- The state of the room is gone when it stays empty for a few minutes or the server restarts. Save what matters.
- After a drop, the component joins again by itself **if** the `join` is in `onMount`.
- To count people, use [presence](#quem-esta-na-sala). Counting entries in `onJoin` counts tabs.

---
titulo: Just the real time
descricao: Live Components in an Express, Fastify or Elysia server you already have, on Node.js too.
---

Live Components are separate packages. You can use them without the rest of FluxStack, with the server you already have.

| Package | What for |
| --- | --- |
| `@fluxstack/live` | The core: components, rooms, sign-in |
| `@fluxstack/live-express`, `-fastify`, `-elysia` | Connect the core to your server. Pick one |
| `@fluxstack/live-react`, `-vue`, `-client` | The browser: React, Vue or plain JavaScript |

## The component

It is the same as in a FluxStack project:

```ts server/Counter.ts
import { LiveComponent } from '@fluxstack/live'

export class Counter extends LiveComponent<typeof Counter.defaultState> {
  static componentName = 'Counter'
  static singleton = true
  static publicActions = ['add'] as const
  static updatableFields = [] as const
  static defaultState = { total: 0 }

  add() {
    this.state.total++
  }
}
```

## Express

```bash sozinho
npm install @fluxstack/live @fluxstack/live-express express ws
```

```ts server/express.ts
import { createServer } from 'node:http'
import express from 'express'
import { LiveServer } from '@fluxstack/live'
import { ExpressTransport } from '@fluxstack/live-express'
import { Counter } from './Counter'

const app = express()
app.get('/', (_request, response) => void response.send('up'))

const server = createServer(app)
const live = new LiveServer({
  transport: new ExpressTransport(app, server),
  components: [Counter],
  sse: true, // besides WebSocket
  http: true,
})

await live.start()
server.listen(Number(process.env.PORT ?? 3000)) // server, not app
```

## Fastify

```bash sozinho
npm install @fluxstack/live @fluxstack/live-fastify fastify @fastify/websocket
```

```ts server/fastify.ts
import websocket from '@fastify/websocket'
import Fastify from 'fastify'
import { LiveServer } from '@fluxstack/live'
import { FastifyTransport } from '@fluxstack/live-fastify'
import { Counter } from './Counter'

const app = Fastify()
await app.register(websocket, { options: { maxPayload: 1024 * 1024 } })
app.get('/', async () => 'up')

const live = new LiveServer({
  transport: new FastifyTransport(app),
  components: [Counter],
  sse: true,
  http: true,
})

await live.start()
app.addHook('preClose', async () => live.closeHttpSessions()) // without this, app.close() waits for everyone connected
app.addHook('onClose', () => live.shutdown())
await app.listen({ port: Number(process.env.PORT ?? 3000) })
```

CORS and cookies from plugins such as `@fastify/cors` also apply to the real-time routes.

## Elysia

```bash sozinho
bun add @fluxstack/live @fluxstack/live-elysia elysia
```

```ts server/elysia.ts
import { Elysia } from 'elysia'
import { LiveServer } from '@fluxstack/live'
import { ElysiaTransport } from '@fluxstack/live-elysia'
import { Counter } from './Counter'

const app = new Elysia().get('/', () => 'up')

const live = new LiveServer({
  transport: new ElysiaTransport(app),
  components: [Counter],
  sse: true,
  http: true,
})

await live.start()
app.listen(Number(process.env.PORT ?? 3000))
```

## Several servers

With a Redis, the same room can serve people connected to different servers. **It is experimental:** we have tested it, but it has no production use yet. It works for your own `LiveServer`, as in the examples above; in a full FluxStack project there is no way to turn it on yet, and what is supported is still [one server](/docs/limites#um-servidor).

```bash sozinho
npm install @fluxstack/live-redis ioredis
```

The room and the component are written as for a single server:

```ts server/Board.ts
import { LiveComponent, LiveRoom } from '@fluxstack/live'

export interface Note {
  id: string
  text: string
}

export class BoardRoom extends LiveRoom<{ notes: Note[] }, Record<string, never>, { added: Note }> {
  static roomName = 'board'
  static defaultState = { notes: [] as Note[] }
  static defaultMeta = {}

  write(text: string) {
    const note = { id: crypto.randomUUID(), text } // an id that never repeats across servers
    this.setState({ notes: [...this.state.notes, note].slice(-50) })
    this.emit('added', note)
  }
}

export class Board extends LiveComponent<typeof Board.defaultState> {
  static componentName = 'Board'
  static publicActions = ['write'] as const
  static updatableFields = [] as const
  static defaultState = { notes: [] as Note[] }

  protected override async onMount() {
    const room = this.$room(BoardRoom, 'general')
    room.on('added', (note) => {
      this.state.notes = [...this.state.notes, note].slice(-50)
    })
    const { rejected } = await room.join()
    if (!rejected) this.state.notes = room.state.notes
  }

  write({ text }: { text: string }) {
    const clean = String(text).trim().slice(0, 200)
    if (clean) this.$room(BoardRoom, 'general').write(clean)
  }
}
```

What changes are the server options, the same on all of them:

```ts server/several.ts
import { createServer } from 'node:http'
import express from 'express'
import Redis from 'ioredis'
import { LiveServer } from '@fluxstack/live'
import { ExpressTransport } from '@fluxstack/live-express'
import { RedisClusterAdapter, RedisRoomAdapter } from '@fluxstack/live-redis'
import { Board, BoardRoom } from './Board'
import { Counter } from './Counter'

const app = express()
const server = createServer(app)
const redis = new Redis(process.env.REDIS_URL ?? 'redis://localhost:6379')

const live = new LiveServer({
  transport: new ExpressTransport(app, server),
  components: [Counter, Board],
  rooms: [BoardRoom],
  sse: true,
  http: true,
  cluster: new RedisClusterAdapter({ redis }), // the singleton components
  roomPubSub: new RedisRoomAdapter({ redis }), // who is in each room
  relayRoomEvents: true, // the events of the rooms
  shareRoomState: true, // their state
})

await live.start()
server.listen(Number(process.env.PORT ?? 3000))
```

| Option | What becomes shared by all |
| --- | --- |
| `cluster` | The `singleton` components. One server owns each of them, and another takes over if it goes down |
| `roomPubSub` | [Presence](/docs/guias/salas#quem-esta-na-sala) |
| `relayRoomEvents` | The `emit()` of the rooms. It arrives once to each member |
| `shareRoomState` | The state, the `meta`, the count and the member limit |

The last two are off by default. Before turning them on, know that:

- **Two servers writing the same field at the same time:** the last one stays. Two `total + 1` may count as one. Different fields, and items added to a list, all stay.
- **Events from different servers** may reach each person in a different order. The room state ends up the same on all of them.
- **The items of a list need an `id` that is unique** across servers, as in the example.
- **With Redis down**, each server carries on alone, and the writes are merged when it returns. Events from that interval may be lost.
- **If a server goes down without warning**, whoever was on it still counts in the room for up to 40 seconds.

The rest is in the [package README](https://github.com/FluxStackCore/fluxstack-live/tree/main/packages/redis#room-state-between-servers).

## In React

```tsx client/App.tsx
import { LiveComponentsProvider, useLiveComponent } from '@fluxstack/live-react'

function Counter() {
  const counter = useLiveComponent('Counter', { total: 0 })
  return (
    <button disabled={!counter.$ready} onClick={() => void counter.$call('add')}>
      {counter.$state.total}
    </button>
  )
}

export function App() {
  return (
    <LiveComponentsProvider>
      <Counter />
    </LiveComponentsProvider>
  )
}
```

By name, it works with any server, but the actions have no types. If server and browser code live in the same repository with Vite, there is a plugin that brings in the types of the class: see the [package README](https://github.com/FluxStackCore/fluxstack-live/tree/main/packages/react#readme).

## What is up to you

Pages, sign-in, CSRF, files and deployment belong to your server. To tell the components who signed in, use `live.useAuth(provider)`. The options are in the [core README](https://github.com/FluxStackCore/fluxstack-live/tree/main/packages/core#readme).

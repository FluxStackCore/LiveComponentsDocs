---
titulo: Só o tempo real
descricao: Os Live Components num servidor Express, Fastify ou Elysia que você já tem, inclusive no Node.js.
---

Os Live Components são pacotes separados. Dá para usá-los sem o resto do FluxStack, com o servidor que você já tem.

| Pacote | Para quê |
| --- | --- |
| `@fluxstack/live` | A base: componentes, salas, login |
| `@fluxstack/live-express`, `-fastify`, `-elysia` | Ligam a base ao seu servidor. Escolha um |
| `@fluxstack/live-react`, `-vue`, `-client` | O navegador: React, Vue ou JavaScript puro |

## O componente

É o mesmo de um projeto FluxStack:

```ts servidor/Contador.ts
import { LiveComponent } from '@fluxstack/live'

export class Contador extends LiveComponent<typeof Contador.defaultState> {
  static componentName = 'Contador'
  static singleton = true
  static publicActions = ['somar'] as const
  static updatableFields = [] as const
  static defaultState = { total: 0 }

  somar() {
    this.state.total++
  }
}
```

## Express

```bash sozinho
npm install @fluxstack/live @fluxstack/live-express express ws
```

```ts servidor/express.ts
import { createServer } from 'node:http'
import express from 'express'
import { LiveServer } from '@fluxstack/live'
import { ExpressTransport } from '@fluxstack/live-express'
import { Contador } from './Contador'

const app = express()
app.get('/', (_pedido, resposta) => void resposta.send('no ar'))

const servidor = createServer(app)
const live = new LiveServer({
  transport: new ExpressTransport(app, servidor),
  components: [Contador],
  sse: true, // além do WebSocket
  http: true,
})

await live.start()
servidor.listen(Number(process.env.PORT ?? 3000)) // servidor, e não app
```

## Fastify

```bash sozinho
npm install @fluxstack/live @fluxstack/live-fastify fastify @fastify/websocket
```

```ts servidor/fastify.ts
import websocket from '@fastify/websocket'
import Fastify from 'fastify'
import { LiveServer } from '@fluxstack/live'
import { FastifyTransport } from '@fluxstack/live-fastify'
import { Contador } from './Contador'

const app = Fastify()
await app.register(websocket, { options: { maxPayload: 1024 * 1024 } })
app.get('/', async () => 'no ar')

const live = new LiveServer({
  transport: new FastifyTransport(app),
  components: [Contador],
  sse: true,
  http: true,
})

await live.start()
await app.listen({ port: Number(process.env.PORT ?? 3000) })
```

## Elysia

```bash sozinho
bun add @fluxstack/live @fluxstack/live-elysia elysia
```

```ts servidor/elysia.ts
import { Elysia } from 'elysia'
import { LiveServer } from '@fluxstack/live'
import { ElysiaTransport } from '@fluxstack/live-elysia'
import { Contador } from './Contador'

const app = new Elysia().get('/', () => 'no ar')

const live = new LiveServer({
  transport: new ElysiaTransport(app),
  components: [Contador],
  sse: true,
  http: true,
})

await live.start()
app.listen(Number(process.env.PORT ?? 3000))
```

## No React

```tsx cliente/App.tsx
import { LiveComponentsProvider, useLiveComponent } from '@fluxstack/live-react'

function Contador() {
  const contador = useLiveComponent('Contador', { total: 0 })
  return (
    <button disabled={!contador.$ready} onClick={() => void contador.$call('somar')}>
      {contador.$state.total}
    </button>
  )
}

export function App() {
  return (
    <LiveComponentsProvider>
      <Contador />
    </LiveComponentsProvider>
  )
}
```

Pelo nome, funciona com qualquer servidor, mas as ações não têm tipos. Se servidor e navegador estão no mesmo repositório com Vite, há um plugin que traz os tipos da classe: veja o [README do pacote](https://github.com/FluxStackCore/fluxstack-live/tree/main/packages/react#readme).

## O que fica por sua conta

Páginas, login, CSRF, arquivos e publicação são do seu servidor. Para dizer aos componentes quem entrou, use `live.useAuth(provider)`. As opções estão no [README da base](https://github.com/FluxStackCore/fluxstack-live/tree/main/packages/core#readme).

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
app.addHook('preClose', async () => live.closeHttpSessions()) // sem isto, app.close() espera quem está conectado
app.addHook('onClose', () => live.shutdown())
await app.listen({ port: Number(process.env.PORT ?? 3000) })
```

CORS e cookies de plugins como `@fastify/cors` valem também nas rotas do tempo real.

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

## Vários servidores

Com um Redis, a mesma sala pode atender gente ligada em servidores diferentes. **É experimental:** foi testado por nós, mas ainda não tem uso em produção. Vale para o seu `LiveServer`, como nos exemplos acima; num projeto FluxStack completo ainda não há como ligar, e o suportado continua sendo [um servidor](/docs/limites#um-servidor).

```bash sozinho
npm install @fluxstack/live-redis ioredis
```

A sala e o componente são escritos como para um servidor só:

```ts servidor/Mural.ts
import { LiveComponent, LiveRoom } from '@fluxstack/live'

export interface Recado {
  id: string
  texto: string
}

export class MuralRoom extends LiveRoom<{ recados: Recado[] }, Record<string, never>, { novo: Recado }> {
  static roomName = 'mural'
  static defaultState = { recados: [] as Recado[] }
  static defaultMeta = {}

  escrever(texto: string) {
    const recado = { id: crypto.randomUUID(), texto } // um id que não se repete entre servidores
    this.setState({ recados: [...this.state.recados, recado].slice(-50) })
    this.emit('novo', recado)
  }
}

export class Mural extends LiveComponent<typeof Mural.defaultState> {
  static componentName = 'Mural'
  static publicActions = ['escrever'] as const
  static updatableFields = [] as const
  static defaultState = { recados: [] as Recado[] }

  protected override async onMount() {
    const sala = this.$room(MuralRoom, 'geral')
    sala.on('novo', (recado) => {
      this.state.recados = [...this.state.recados, recado].slice(-50)
    })
    const { rejected } = await sala.join()
    if (!rejected) this.state.recados = sala.state.recados
  }

  escrever({ texto }: { texto: string }) {
    const limpo = String(texto).trim().slice(0, 200)
    if (limpo) this.$room(MuralRoom, 'geral').escrever(limpo)
  }
}
```

O que muda são as opções do servidor, iguais em todos eles:

```ts servidor/varios.ts
import { createServer } from 'node:http'
import express from 'express'
import Redis from 'ioredis'
import { LiveServer } from '@fluxstack/live'
import { ExpressTransport } from '@fluxstack/live-express'
import { RedisClusterAdapter, RedisRoomAdapter } from '@fluxstack/live-redis'
import { Contador } from './Contador'
import { Mural, MuralRoom } from './Mural'

const app = express()
const servidor = createServer(app)
const redis = new Redis(process.env.REDIS_URL ?? 'redis://localhost:6379')

const live = new LiveServer({
  transport: new ExpressTransport(app, servidor),
  components: [Contador, Mural],
  rooms: [MuralRoom],
  sse: true,
  http: true,
  cluster: new RedisClusterAdapter({ redis }), // os componentes singleton
  roomPubSub: new RedisRoomAdapter({ redis }), // quem está em cada sala
  relayRoomEvents: true, // os avisos das salas
  shareRoomState: true, // o estado delas
})

await live.start()
servidor.listen(Number(process.env.PORT ?? 3000))
```

| Opção | O que passa a ser de todos |
| --- | --- |
| `cluster` | Os componentes `singleton`. Um servidor é o dono, e outro assume se ele cair |
| `roomPubSub` | A [presença](/docs/guias/salas#quem-esta-na-sala) |
| `relayRoomEvents` | O `emit()` das salas. Chega uma vez a cada membro |
| `shareRoomState` | O estado, a `meta`, a contagem e o limite de membros |

As duas últimas vêm desligadas. Antes de ligar, saiba:

- **Dois servidores gravando o mesmo campo ao mesmo tempo:** fica o último. Dois `total + 1` podem contar um só. Campos diferentes e itens acrescentados a uma lista ficam todos.
- **Avisos de servidores diferentes** podem chegar em outra ordem a cada pessoa. O estado da sala termina igual em todos.
- **Os itens de uma lista precisam de um `id` único** entre os servidores, como no exemplo.
- **Com o Redis fora do ar**, cada servidor segue sozinho, e as gravações se juntam na volta. Os avisos desse meio-tempo podem se perder.
- **Se um servidor cai sem avisar**, quem estava nele ainda conta na sala por até 40 segundos.

O resto está no [README do pacote](https://github.com/FluxStackCore/fluxstack-live/tree/main/packages/redis#room-state-between-servers).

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

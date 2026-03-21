import { useState, useEffect, useRef, useCallback } from 'react'
import mermaid from 'mermaid'
import { Live } from '@/core/client'
import { LiveCounter } from '@server/live/LiveCounter'
import { LiveLocalCounter } from '@server/live/LiveLocalCounter'
import { LiveForm } from '@server/live/LiveForm'
import { CursorsDemo } from '../live/CursorsDemo'
import { ClockDemo } from '../live/ClockDemo'

// ─── Mermaid Init ───────────────────────────────────────────────────────────────

mermaid.initialize({
  startOnLoad: false,
  theme: 'dark',
  themeVariables: {
    primaryColor: '#7c3aed',
    primaryTextColor: '#e2e8f0',
    primaryBorderColor: '#8b5cf6',
    lineColor: '#a78bfa',
    secondaryColor: '#1e1b4b',
    tertiaryColor: '#0f172a',
    fontFamily: 'ui-monospace, monospace',
    fontSize: '14px',
    background: '#0f172a',
    mainBkg: '#1e1b4b',
    nodeBorder: '#8b5cf6',
    clusterBkg: '#1e1b4b',
    clusterBorder: '#4c1d95',
    titleColor: '#e2e8f0',
    edgeLabelBackground: '#1e1b4b',
    nodeTextColor: '#e2e8f0',
  },
})

function MermaidDiagram({ chart, className = '' }: { chart: string; className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [svg, setSvg] = useState('')
  const idRef = useRef(`mermaid-${Math.random().toString(36).slice(2, 9)}`)

  const renderChart = useCallback(async () => {
    try {
      const { svg: renderedSvg } = await mermaid.render(idRef.current, chart)
      setSvg(renderedSvg)
    } catch {
      // fallback: show raw chart
      setSvg('')
    }
  }, [chart])

  useEffect(() => {
    renderChart()
  }, [renderChart])

  if (!svg) {
    return (
      <div className={`bg-black/40 border border-white/10 rounded-xl p-4 font-mono text-xs text-gray-400 overflow-x-auto ${className}`}>
        <pre>{chart}</pre>
      </div>
    )
  }

  return (
    <div
      ref={containerRef}
      className={`bg-black/30 border border-white/10 rounded-xl p-6 overflow-x-auto flex justify-center [&_svg]:max-w-full ${className}`}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  )
}

// ─── Reusable Components ────────────────────────────────────────────────────────

function CodeBlock({ code, language = 'typescript', title, className = 'my-4' }: { code: string; language?: string; title?: string; className?: string }) {
  const [copied, setCopied] = useState(false)
  const handleCopy = () => {
    navigator.clipboard.writeText(code)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }
  return (
    <div className={`relative group rounded-xl overflow-hidden border border-white/10 ${className}`}>
      {title && (
        <div className="flex items-center justify-between px-4 py-2 bg-white/5 border-b border-white/10">
          <span className="text-xs text-gray-400 font-mono">{title}</span>
          <span className="text-xs text-purple-400">{language}</span>
        </div>
      )}
      <pre className="p-4 bg-black/40 overflow-x-auto text-sm leading-relaxed">
        <code className="text-gray-300 font-mono whitespace-pre">{code}</code>
      </pre>
      <button
        onClick={handleCopy}
        className="absolute top-2 right-2 px-2 py-1 text-xs bg-white/10 hover:bg-white/20 text-gray-400 rounded transition-all opacity-0 group-hover:opacity-100"
      >
        {copied ? 'Copiado!' : 'Copiar'}
      </button>
    </div>
  )
}

function Hl({ children }: { children: React.ReactNode }) {
  return <code className="px-1.5 py-0.5 bg-purple-500/20 text-purple-300 rounded text-sm font-mono">{children}</code>
}

function InfoBox({ children, type = 'info' }: { children: React.ReactNode; type?: 'info' | 'warning' | 'tip' }) {
  const styles = {
    info: 'bg-blue-500/10 border-blue-500/30 text-blue-200',
    warning: 'bg-amber-500/10 border-amber-500/30 text-amber-200',
    tip: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200',
  }
  const icons = { info: 'i', warning: '!', tip: '*' }
  return (
    <div className={`border rounded-xl p-4 my-4 ${styles[type]}`}>
      <div className="flex items-start gap-3">
        <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold shrink-0 mt-0.5 ${
          type === 'info' ? 'bg-blue-500/30' : type === 'warning' ? 'bg-amber-500/30' : 'bg-emerald-500/30'
        }`}>{icons[type]}</span>
        <div className="text-sm leading-relaxed">{children}</div>
      </div>
    </div>
  )
}

// ─── Framework Tabs ──────────────────────────────────────────────────────────────

type FrameworkId = 'elysia' | 'express' | 'fastify' | 'react'

function FrameworkTabs({ frameworks }: {
  frameworks: readonly { id: FrameworkId; label: string; subtitle: string; color: string }[]
}) {
  const [active, setActive] = useState<FrameworkId>('elysia')

  const colorMap: Record<string, { active: string; inactive: string }> = {
    violet: { active: 'bg-violet-500/20 border-violet-500/50 text-violet-200', inactive: 'hover:border-violet-500/30' },
    blue: { active: 'bg-blue-500/20 border-blue-500/50 text-blue-200', inactive: 'hover:border-blue-500/30' },
    emerald: { active: 'bg-emerald-500/20 border-emerald-500/50 text-emerald-200', inactive: 'hover:border-emerald-500/30' },
    cyan: { active: 'bg-cyan-500/20 border-cyan-500/50 text-cyan-200', inactive: 'hover:border-cyan-500/30' },
  }

  return (
    <div>
      {/* Tab buttons */}
      <div className="flex flex-wrap gap-2 mb-6">
        {frameworks.map((fw) => {
          const isActive = active === fw.id
          const colors = colorMap[fw.color]
          return (
            <button
              key={fw.id}
              onClick={() => setActive(fw.id)}
              className={`px-4 py-2 rounded-lg text-sm font-medium border transition-all ${
                isActive
                  ? colors.active
                  : `bg-white/5 border-white/10 text-gray-400 hover:text-gray-200 hover:bg-white/10 ${colors.inactive}`
              }`}
            >
              {fw.label} <span className="text-xs opacity-60 ml-1">{fw.subtitle}</span>
            </button>
          )
        })}
      </div>

      {/* Tab content */}
      {active === 'elysia' && (
        <div>
          <CodeBlock
            title="Instalacao"
            language="bash"
            code={`bun add @fluxstack/live @fluxstack/live-elysia`}
          />

          <h3 className="text-sm font-semibold text-purple-300 mt-6 mb-2">Com auto-discovery (recomendado)</h3>
          <CodeBlock
            title="server.ts — Auto-discovery"
            code={`import { Elysia } from 'elysia'
import { LiveServer } from '@fluxstack/live'
import { ElysiaTransport } from '@fluxstack/live-elysia'
import { join } from 'path'

// Importe APOS a primeira execucao (start() gera este arquivo)
import { liveComponentClasses } from './live/auto-generated-components'

const app = new Elysia()

const liveServer = new LiveServer({
  transport: new ElysiaTransport(app),
  componentsPath: join(import.meta.dir, 'live'), // Dev: escaneia .ts/.js automaticamente
  components: liveComponentClasses,               // Prod: garante que o bundler inclua tudo
  wsPath: '/api/live/ws',
  debug: true,
})

// start() gera auto-generated-components.ts e registra componentes
await liveServer.start()
app.listen(3000)`}
          />

          <InfoBox type="warning">
            <strong>Primeiro run:</strong> Execute o servidor apenas com <Hl>componentsPath</Hl> (sem o import).
            O <Hl>start()</Hl> gera <Hl>auto-generated-components.ts</Hl> na pasta dos componentes.
            Depois, adicione o import e <Hl>components: liveComponentClasses</Hl> ao seu codigo.
          </InfoBox>

          <InfoBox type="info">
            <strong>Por que preciso dos dois?</strong> Em dev, <Hl>componentsPath</Hl> descobre
            componentes via <Hl>import()</Hl> dinamico do filesystem. Mas bundlers de producao
            (como <Hl>bun build</Hl>) compilam tudo em um unico arquivo — imports dinamicos do
            filesystem sao perdidos e o servidor inicia com <strong>0 componentes</strong>.{' '}
            O import de <Hl>auto-generated-components.ts</Hl> da ao bundler uma cadeia de
            imports estaticos para seguir, garantindo que todas as classes entrem no bundle.
          </InfoBox>

          <h3 className="text-sm font-semibold text-blue-300 mt-6 mb-2">Com registro manual</h3>
          <CodeBlock
            title="server.ts — Registro manual"
            code={`import { Elysia } from 'elysia'
import { LiveServer } from '@fluxstack/live'
import { ElysiaTransport } from '@fluxstack/live-elysia'
import { LiveCounter } from './components/LiveCounter'

const app = new Elysia()

const liveServer = new LiveServer({
  transport: new ElysiaTransport(app),
  components: [LiveCounter],  // Registro estatico (funciona em prod)
})

await liveServer.start()
app.listen(3000)`}
          />

          <InfoBox type="tip">
            O <Hl>ElysiaTransport</Hl> usa o WebSocket nativo do Bun — sem dependencias extras.
            O <Hl>componentsPath</Hl> escaneia todos os arquivos <Hl>.ts</Hl> / <Hl>.js</Hl> da pasta e registra
            automaticamente qualquer classe que estenda <Hl>LiveComponent</Hl> (detecta via <Hl>static componentName</Hl>).
            O <Hl>start()</Hl> tambem gera o arquivo <Hl>auto-generated-components.ts</Hl> na pasta dos componentes.
          </InfoBox>
        </div>
      )}

      {active === 'express' && (
        <div>
          <CodeBlock
            title="Instalacao"
            language="bash"
            code={`npm install @fluxstack/live @fluxstack/live-express express ws`}
          />

          <h3 className="text-sm font-semibold text-purple-300 mt-6 mb-2">Opcao 1: Middleware (mais simples)</h3>
          <CodeBlock
            title="server.ts — Middleware"
            code={`import express from 'express'
import { live } from '@fluxstack/live-express'

const app = express()

// Uma linha — configura WS, rotas HTTP e client bundle
app.use(live({ componentsPath: './components' }))

app.listen(3000)`}
          />

          <h3 className="text-sm font-semibold text-blue-300 mt-6 mb-2">Opcao 2: Factory Function</h3>
          <CodeBlock
            title="server.ts — Factory"
            code={`import express from 'express'
import { expressLive } from '@fluxstack/live-express'

const app = express()

const { httpServer, liveServer } = await expressLive(app, {
  componentsPath: './components',
  wsPath: '/api/live/ws',       // Endpoint WebSocket
  debug: true,                   // Logs detalhados
})

// componentsPath faz auto-discovery — registro manual opcional
httpServer.listen(3000)`}
          />

          <h3 className="text-sm font-semibold text-emerald-300 mt-6 mb-2">Opcao 3: Manual (controle total)</h3>
          <CodeBlock
            title="server.ts — Manual"
            code={`import express from 'express'
import http from 'http'
import { LiveServer } from '@fluxstack/live'
import { ExpressTransport } from '@fluxstack/live-express'
import { join } from 'path'

// Gerado automaticamente pelo start() — importe para prod builds
import { liveComponentClasses } from './components/auto-generated-components'

const app = express()
const httpServer = http.createServer(app)

const transport = new ExpressTransport(app, httpServer, {
  maxPayload: 10 * 1024 * 1024,   // 10MB max
  perMessageDeflate: true,          // Compressao
})

const liveServer = new LiveServer({
  transport,
  componentsPath: join(import.meta.dir, 'components'), // Dev: auto-discovery
  components: liveComponentClasses,                     // Prod: static bundle
})
await liveServer.start()

httpServer.listen(3000)`}
          />

          <InfoBox type="info">
            Express usa o package <Hl>ws</Hl> para WebSocket (requer Node.js).
            O <Hl>httpServer</Hl> (http.createServer) e necessario para fazer upgrade do protocolo HTTP → WS.
          </InfoBox>
        </div>
      )}

      {active === 'fastify' && (
        <div>
          <CodeBlock
            title="Instalacao"
            language="bash"
            code={`npm install @fluxstack/live @fluxstack/live-fastify fastify @fastify/websocket`}
          />

          <h3 className="text-sm font-semibold text-purple-300 mt-6 mb-2">Opcao 1: Plugin (recomendado)</h3>
          <CodeBlock
            title="server.ts — Plugin"
            code={`import Fastify from 'fastify'
import { live } from '@fluxstack/live-fastify'

const app = Fastify()

// Registra como plugin Fastify — configura tudo automaticamente
await app.register(live, {
  componentsPath: './components',
  debug: true,
})

await app.listen({ port: 3000 })

// Acessar liveServer via decoracao do Fastify:
// app.liveServer.registerComponent(...)`}
          />

          <h3 className="text-sm font-semibold text-blue-300 mt-6 mb-2">Opcao 2: Factory Function</h3>
          <CodeBlock
            title="server.ts — Factory"
            code={`import Fastify from 'fastify'
import { fastifyLive } from '@fluxstack/live-fastify'

const app = Fastify()

const { liveServer } = await fastifyLive(app, {
  componentsPath: './components',
  wsPath: '/api/live/ws',
})

// componentsPath faz auto-discovery — registro manual opcional
await app.listen({ port: 3000 })`}
          />

          <h3 className="text-sm font-semibold text-emerald-300 mt-6 mb-2">Opcao 3: Manual (controle total)</h3>
          <CodeBlock
            title="server.ts — Manual"
            code={`import Fastify from 'fastify'
import websocket from '@fastify/websocket'
import { LiveServer } from '@fluxstack/live'
import { FastifyTransport } from '@fluxstack/live-fastify'
import { join } from 'path'

// Gerado automaticamente pelo start() — importe para prod builds
import { liveComponentClasses } from './components/auto-generated-components'

const app = Fastify()
await app.register(websocket)

const transport = new FastifyTransport(app, {
  maxPayload: 10 * 1024 * 1024,
  perMessageDeflate: true,
})

const liveServer = new LiveServer({
  transport,
  componentsPath: join(import.meta.dir, 'components'), // Dev: auto-discovery
  components: liveComponentClasses,                     // Prod: static bundle
})
await liveServer.start()

await app.listen({ port: 3000 })`}
          />

          <InfoBox type="tip">
            O plugin <Hl>live()</Hl> registra <Hl>@fastify/websocket</Hl> automaticamente se nao estiver registrado.
            Acesse o LiveServer via <Hl>app.liveServer</Hl> apos registrar o plugin.
          </InfoBox>
        </div>
      )}

      {active === 'react' && (
        <div>
          <CodeBlock
            title="Instalacao"
            language="bash"
            code={`npm install @fluxstack/live-react @fluxstack/live-client`}
          />

          <CodeBlock
            title="app/client/src/live/CounterDemo.tsx"
            language="tsx"
            code={`import { Live } from '@fluxstack/live-react'
import { LiveCounter } from '@server/live/LiveCounter'

export function CounterDemo() {
  // Conecta ao LiveCounter no servidor via WebSocket
  const counter = Live.use(LiveCounter)

  return (
    <div>
      <p>Status: {counter.$connected ? 'Online' : 'Offline'}</p>
      <p>Contagem: {counter.$state.count}</p>

      {/* Chama acoes no servidor */}
      <button onClick={() => counter.increment()}>+</button>
      <button onClick={() => counter.decrement()}>-</button>
      <button onClick={() => counter.reset()}>Reset</button>
    </div>
  )
}`}
          />

          <h3 className="text-lg font-semibold text-white mt-8 mb-3">Opcoes do <Hl>Live.use()</Hl></h3>
          <CodeBlock
            code={`// Basico — instancia isolada por componente
const counter = Live.use(LiveCounter)

// Com sala — multiplos usuarios sincronizam
const chat = Live.use(LiveChat, { room: 'geral' })

// Sem persistencia — estado sempre fresh
const clock = Live.use(LiveClock, { persistState: false })

// Estado inicial customizado
const form = Live.use(LiveForm, {
  initialState: { name: 'Marcos' }
})`}
          />

          <InfoBox type="info">
            <Hl>Live.use()</Hl> retorna um objeto reativo: <Hl>$state</Hl> (estado do servidor),
            <Hl>$connected</Hl> (status WS), <Hl>$loading</Hl> (acao em execucao),
            e todas as <Hl>publicActions</Hl> como metodos diretos.
          </InfoBox>
        </div>
      )}
    </div>
  )
}

// ─── Code / Demo Toggle ─────────────────────────────────────────────────────────

interface CodeFile {
  title: string
  code: string
  language?: string
}

function CodeOrDemo({ files, demo }: {
  files: CodeFile[]
  demo: React.ReactNode
}) {
  const [view, setView] = useState<'demo' | 'code'>('demo')
  return (
    <div className="my-4">
      <div className="flex items-center gap-1 mb-2">
        {(['demo', 'code'] as const).map((v) => (
          <button
            key={v}
            onClick={() => setView(v)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              view === v
                ? 'bg-purple-500/20 border border-purple-500/40 text-purple-200'
                : 'bg-white/5 border border-white/10 text-gray-400 hover:text-gray-200 hover:bg-white/10'
            }`}
          >
            {v === 'demo' ? 'Demo' : 'Codigo'}
          </button>
        ))}
      </div>
      {view === 'demo' ? demo : (
        <div className={`${files.length === 2 ? 'grid grid-cols-1 lg:grid-cols-2 gap-3 items-start' : 'space-y-3'}`}>
          {files.map((f) => (
            <CodeBlock key={f.title} code={f.code} title={f.title} language={f.language ?? 'typescript'} className="" />
          ))}
        </div>
      )}
    </div>
  )
}

// ─── Interactive Demos ──────────────────────────────────────────────────────────

function InteractiveCounterDemo() {
  const counter = Live.use(LiveLocalCounter, {
    persistState: false
  })
  return (
    <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-5 my-4">
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm font-semibold text-gray-300">Demo ao vivo</span>
        <span className={`px-2 py-0.5 rounded-full text-xs ${
          counter.$connected ? 'bg-emerald-500/20 text-emerald-300' : 'bg-red-500/20 text-red-300'
        }`}>{counter.$connected ? 'Conectado' : 'Offline'}</span>
      </div>
      <div className="text-center mb-4">
        <div className="text-5xl font-bold bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
          {counter.$state.count}
        </div>
      </div>
      <div className="flex gap-2 justify-center mb-3">
        <button onClick={() => counter.decrement()} disabled={counter.$loading}
          className="w-10 h-10 flex items-center justify-center text-xl bg-red-500/20 hover:bg-red-500/30 border border-red-500/30 text-red-300 rounded-lg transition-all disabled:opacity-50">-</button>
        <button onClick={() => counter.reset()} disabled={counter.$loading}
          className="px-3 h-10 text-xs bg-gray-500/20 hover:bg-gray-500/30 border border-gray-500/30 text-gray-300 rounded-lg transition-all disabled:opacity-50">Reset</button>
        <button onClick={() => counter.increment()} disabled={counter.$loading}
          className="w-10 h-10 flex items-center justify-center text-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/30 text-emerald-300 rounded-lg transition-all disabled:opacity-50">+</button>
      </div>
      <details>
        <summary className="text-gray-500 text-xs cursor-pointer">Estado do servidor</summary>
        <pre className="mt-2 p-2 bg-black/40 rounded-lg text-xs text-green-400 overflow-auto">{JSON.stringify(counter.$state, null, 2)}</pre>
      </details>
    </div>
  )
}

function InteractiveSharedDemo() {
  const a = Live.use(LiveCounter, { room: 'docs-shared', persistState: false })
  const b = Live.use(LiveCounter, { room: 'docs-shared', persistState: false })
  return (
    <div className="grid grid-cols-2 gap-3 my-4">
      {[{ label: 'Instancia A', c: a }, { label: 'Instancia B', c: b }].map(({ label, c }) => (
        <div key={label} className="bg-white/5 border border-white/10 rounded-xl p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-gray-400">{label}</span>
            <span className={`w-2 h-2 rounded-full ${c.$connected ? 'bg-emerald-400' : 'bg-red-400'}`} />
          </div>
          <div className="text-center mb-3">
            <div className="text-4xl font-bold bg-gradient-to-r from-amber-400 to-rose-400 bg-clip-text text-transparent">{c.$state.count}</div>
          </div>
          <div className="flex gap-2 justify-center">
            <button onClick={() => c.decrement()} className="w-8 h-8 flex items-center justify-center text-lg bg-red-500/20 hover:bg-red-500/30 border border-red-500/30 text-red-300 rounded-lg transition-all">-</button>
            <button onClick={() => c.increment()} className="w-8 h-8 flex items-center justify-center text-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/30 text-emerald-300 rounded-lg transition-all">+</button>
          </div>
        </div>
      ))}
    </div>
  )
}

function InteractiveFormDemo() {
  const form = Live.use(LiveForm)
  if (form.submitted) {
    return (
      <div className="bg-white/5 border border-white/10 rounded-xl p-5 my-4 text-center">
        <p className="text-white font-semibold mb-1">Enviado!</p>
        <p className="text-gray-400 text-sm">Nome: <span className="text-emerald-300">{form.name}</span> | Email: <span className="text-emerald-300">{form.email}</span></p>
        <button onClick={() => form.reset()} className="mt-3 px-3 py-1.5 bg-purple-500/20 border border-purple-500/30 text-purple-200 rounded-lg text-xs hover:bg-purple-500/30 transition-all">Resetar</button>
      </div>
    )
  }
  return (
    <div className="bg-white/5 border border-white/10 rounded-xl p-5 my-4">
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm font-semibold text-gray-300">Demo: $field()</span>
        <span className={`px-2 py-0.5 rounded-full text-xs ${form.$connected ? 'bg-emerald-500/20 text-emerald-300' : 'bg-red-500/20 text-red-300'}`}>
          {form.$connected ? 'Conectado' : 'Offline'}
        </span>
      </div>
      <div className="space-y-2">
        <div>
          <label className="block text-gray-400 text-xs mb-1">Nome <span className="text-purple-400">(blur)</span></label>
          <input {...form.$field('name', { syncOn: 'blur' })} placeholder="Seu nome"
            className="w-full px-3 py-2 bg-white/5 border border-white/20 rounded-lg text-white placeholder-gray-500 focus:border-purple-500 focus:outline-none text-sm" />
        </div>
        <div>
          <label className="block text-gray-400 text-xs mb-1">Email <span className="text-blue-400">(500ms)</span></label>
          <input {...form.$field('email', { syncOn: 'change', debounce: 500 })} type="email" placeholder="seu@email.com"
            className="w-full px-3 py-2 bg-white/5 border border-white/20 rounded-lg text-white placeholder-gray-500 focus:border-purple-500 focus:outline-none text-sm" />
        </div>
        <div className="flex gap-2">
          <button onClick={async () => { try { await form.$sync(); await form.submit() } catch (e: any) { alert(e.message) } }} disabled={!form.$connected}
            className="flex-1 px-3 py-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg text-sm font-medium disabled:opacity-50 transition-all">
            {form.$loading ? 'Enviando...' : 'Enviar'}
          </button>
          <button onClick={() => form.reset()} className="px-3 py-2 bg-gray-600 text-white rounded-lg text-sm hover:bg-gray-500 transition-all">Limpar</button>
        </div>
      </div>
      <details className="mt-3">
        <summary className="text-gray-500 text-xs cursor-pointer">Estado do servidor</summary>
        <pre className="mt-2 p-2 bg-black/40 rounded-lg text-xs text-green-400 overflow-auto">{JSON.stringify(form.$state, null, 2)}</pre>
      </details>
    </div>
  )
}

// ─── Sidebar Navigation Structure ───────────────────────────────────────────────

interface NavGroup {
  title: string
  items: { id: string; label: string }[]
}

const navigation: NavGroup[] = [
  {
    title: 'Introducao',
    items: [
      { id: 'overview', label: 'O que sao Live Components?' },
      { id: 'architecture', label: 'Arquitetura' },
    ],
  },
  {
    title: 'Packages',
    items: [
      { id: 'packages', label: 'Arquitetura de Packages' },
      { id: 'installation', label: 'Instalacao' },
    ],
  },
  {
    title: 'Framework Setup',
    items: [
      { id: 'framework-setup', label: 'Setup por Framework' },
    ],
  },
  {
    title: 'Primeiros Passos',
    items: [
      { id: 'server-component', label: 'Server + Client' },
      { id: 'result', label: 'Resultado (Demo)' },
    ],
  },
  {
    title: 'Estado',
    items: [
      { id: 'direct-access', label: 'Direto vs setState' },
      { id: 'set-value', label: 'setValue (Generico)' },
    ],
  },
  {
    title: 'Formularios',
    items: [
      { id: 'field-binding', label: '$field() Binding' },
    ],
  },
  {
    title: 'Multi-User',
    items: [
      { id: 'rooms', label: 'Room System' },
      { id: 'room-emit', label: 'Emitir Eventos' },
      { id: 'room-listen', label: 'Escutar Eventos' },
      { id: 'room-demo', label: 'Demo Compartilhada' },
      { id: 'cursors-demo', label: 'Live Cursors' },
      { id: 'room-flow', label: 'Fluxo de Eventos' },
    ],
  },
  {
    title: 'Avancado',
    items: [
      { id: 'server-tasks', label: 'Server Tasks (Clock)' },
      { id: 'lifecycle', label: 'Ciclo de Vida' },
      { id: 'constructor', label: 'Constructor & Destroy' },
      { id: 'state-signing', label: 'Assinatura de Estado' },
    ],
  },
  {
    title: 'Horizontal Scaling',
    items: [
      { id: 'cluster-overview', label: 'Cluster Overview' },
      { id: 'cluster-setup', label: 'Setup com Redis' },
      { id: 'cluster-keys', label: 'Redis Keys & Config' },
      { id: 'cluster-failover', label: 'Failover & Split-Brain' },
      { id: 'cluster-custom', label: 'Custom Adapter' },
    ],
  },
  {
    title: 'Referencia',
    items: [
      { id: 'client-api', label: 'Client API' },
      { id: 'server-api', label: 'Server API' },
      { id: 'rules', label: 'Regras e Boas Praticas' },
    ],
  },
]

// ─── Sidebar Component ──────────────────────────────────────────────────────────

function Sidebar({ activeId }: { activeId: string }) {
  return (
    <aside className="w-64 shrink-0 hidden lg:block border-r border-white/10 bg-slate-900/80 backdrop-blur-md">
      <div className="sticky top-[72px] h-[calc(100vh-72px)] overflow-y-auto py-8 px-5 custom-scrollbar">
        <div className="mb-8">
          <h2 className="text-lg font-bold bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
            Live Components
          </h2>
          <p className="text-xs text-gray-500 mt-1">v{__FLUXSTACK_LIVE_VERSION__} — @fluxstack/live</p>
        </div>

        <nav className="space-y-6">
          {navigation.map((group) => (
            <div key={group.title}>
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 pl-3">
                {group.title}
              </h3>
              <ul className="space-y-0.5">
                {group.items.map((item) => {
                  const isActive = activeId === item.id
                  return (
                    <li key={item.id}>
                      <a
                        href={`#${item.id}`}
                        className={`block pl-3 pr-2 py-1.5 rounded-lg text-sm transition-all border-l-2 ${
                          isActive
                            ? 'border-purple-400 bg-purple-500/10 text-white font-medium'
                            : 'border-transparent text-gray-400 hover:text-gray-200 hover:bg-white/5'
                        }`}
                      >
                        {item.label}
                      </a>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </nav>
      </div>
    </aside>
  )
}

// ─── Mobile TOC ─────────────────────────────────────────────────────────────────

function MobileToc() {
  const [open, setOpen] = useState(false)
  return (
    <div className="lg:hidden mb-6">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-sm text-gray-300"
      >
        <span>Navegacao</span>
        <span className={`transition-transform ${open ? 'rotate-180' : ''}`}>&#x25BC;</span>
      </button>
      {open && (
        <nav className="mt-2 p-4 bg-white/5 border border-white/10 rounded-xl space-y-4 max-h-80 overflow-y-auto">
          {navigation.map((group) => (
            <div key={group.title}>
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">{group.title}</h3>
              <ul className="space-y-0.5">
                {group.items.map((item) => (
                  <li key={item.id}>
                    <a href={`#${item.id}`} onClick={() => setOpen(false)}
                      className="block py-1 text-sm text-gray-400 hover:text-purple-300 transition-colors">{item.label}</a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      )}
    </div>
  )
}

// ─── Main Page ──────────────────────────────────────────────────────────────────

export function LiveDocsPage() {
  const [activeId, setActiveId] = useState('overview')
  const contentRef = useRef<HTMLDivElement>(null)

  // Intersection observer to track active section
  useEffect(() => {
    const allIds = navigation.flatMap(g => g.items.map(i => i.id))
    const observers: IntersectionObserver[] = []

    const callback = (entries: IntersectionObserverEntry[]) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          setActiveId(entry.target.id)
        }
      }
    }

    const observer = new IntersectionObserver(callback, {
      rootMargin: '-80px 0px -60% 0px',
      threshold: 0,
    })

    for (const id of allIds) {
      const el = document.getElementById(id)
      if (el) observer.observe(el)
    }

    observers.push(observer)

    return () => {
      for (const obs of observers) obs.disconnect()
    }
  }, [])

  return (
    <div className="flex min-h-[calc(100vh-72px)]">
      {/* Sidebar */}
      <Sidebar activeId={activeId} />

      {/* Content */}
      <main ref={contentRef} className="flex-1 min-w-0 px-6 lg:px-10 py-8">
        <div>

          <MobileToc />

          {/* ─── Hero ──────────────────────────────────────────────── */}
          <div className="mb-16">
            <h1 className="text-4xl lg:text-5xl font-bold mb-4 bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
              Live Components
            </h1>
            <p className="text-lg text-gray-300 leading-relaxed">
              Componentes reativos com estado no servidor, sincronizados em tempo real via WebSocket.
              Inspirado em <span className="text-purple-400 font-semibold">Laravel Livewire</span> e <span className="text-blue-400 font-semibold">Phoenix LiveView</span>.
            </p>
            <div className="flex flex-wrap gap-2 mt-5">
              {['Server-Side State', 'WebSocket Sync', 'Reactive Proxy', 'Room Events', 'Persistence', 'Type-Safe', 'publicActions'].map((f) => (
                <span key={f} className="px-2.5 py-1 bg-white/5 border border-white/10 text-gray-400 rounded-full text-xs">{f}</span>
              ))}
            </div>
          </div>

          {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
          {/* ─── GRUPO: Introducao ─────────────────────────────────── */}
          {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}

          {/* ─── Overview ──────────────────────────────────────────── */}
          <section id="overview" className="scroll-mt-24 mb-16">
            <h2 className="text-2xl font-bold text-white mb-5">O que sao Live Components?</h2>
            <p className="text-gray-300 leading-relaxed mb-6">
              Live Components sao componentes cujo <strong className="text-white">estado vive no servidor</strong>.
              Quando o estado muda no server, ele e automaticamente sincronizado com o frontend via WebSocket.
              O frontend apenas renderiza o estado recebido e envia acoes de volta ao servidor.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
              {[
                { icon: '\u26A1', title: 'Server-Side State', desc: 'Estado gerenciado no servidor com sync automatico.' },
                { icon: '\uD83D\uDD04', title: 'Real-Time Sync', desc: 'Mudancas propagam instantaneamente via WebSocket.' },
                { icon: '\uD83D\uDC65', title: 'Multi-User Rooms', desc: 'Sistema de salas para sincronizar usuarios.' },
              ].map((card) => (
                <div key={card.title} className="bg-white/5 border border-white/10 rounded-xl p-5">
                  <div className="text-2xl mb-2">{card.icon}</div>
                  <h4 className="text-white font-semibold text-sm mb-1">{card.title}</h4>
                  <p className="text-gray-400 text-sm leading-relaxed">{card.desc}</p>
                </div>
              ))}
            </div>
          </section>

          {/* ─── Architecture ──────────────────────────────────────── */}
          <section id="architecture" className="scroll-mt-24 mb-16">
            <h2 className="text-2xl font-bold text-white mb-5">Arquitetura</h2>
            <p className="text-gray-300 leading-relaxed mb-6">
              O fluxo de dados segue um ciclo: o frontend monta o componente via <Hl>COMPONENT_MOUNT</Hl>,
              chama acoes via <Hl>CALL_ACTION</Hl>, o servidor processa e envia <Hl>STATE_DELTA</Hl> de volta automaticamente.
            </p>

            <h3 className="text-sm font-semibold text-purple-300 mb-3">Overview (Simplificado)</h3>
            <MermaidDiagram className="mb-6" chart={`sequenceDiagram
    participant F as Frontend (React)
    participant W as WebSocket
    participant S as LiveServer

    F->>F: Live.use(LiveCounter)
    F-->>W: Conecta WS
    W-->>S: CONNECTION_ESTABLISHED

    F->>W: COMPONENT_MOUNT
    W->>S: Cria instancia + onMount()
    S-->>W: STATE_UPDATE (estado inicial + assinado)
    W-->>F: $connected = true

    Note over F,S: Interacao

    F->>W: CALL_ACTION: increment
    W->>S: Valida auth + payload
    S->>S: this.count++ (setState)
    S-->>W: ACTION_RESPONSE (resultado)
    S-->>W: STATE_DELTA { count: 1 }
    W-->>F: $state.count = 1
    F->>F: Re-render automatico`} />

            <h3 className="text-sm font-semibold text-blue-300 mb-3">Protocolo Completo</h3>
            <MermaidDiagram className="mb-6" chart={`sequenceDiagram
    participant C as Client
    participant S as LiveServer

    rect rgba(124, 58, 237, 0.08)
    Note over C,S: 1. Conexao
    C->>S: WebSocket connect
    S-->>C: CONNECTION_ESTABLISHED (connectionId)
    end

    rect rgba(59, 130, 246, 0.08)
    Note over C,S: 2. Montagem
    C->>S: COMPONENT_MOUNT (component, props, room?)
    S->>S: Auth check + cria instancia
    S->>S: onConnect() + onMount()
    S->>S: Assina estado (HMAC-SHA256)
    S-->>C: STATE_UPDATE (state + signedState)
    end

    rect rgba(16, 185, 129, 0.08)
    Note over C,S: 3. Acao (request-response)
    C->>S: CALL_ACTION (action, payload, requestId)
    S->>S: Valida: auth → payload (Zod) → rate limit
    S->>S: Executa metodo → setState()
    S-->>C: ACTION_RESPONSE (result, requestId)
    S-->>C: STATE_DELTA (delta, via batcher)
    end

    rect rgba(245, 158, 11, 0.08)
    Note over C,S: 4. Heartbeat (30s)
    C->>S: COMPONENT_PING
    S-->>C: COMPONENT_PONG
    end

    rect rgba(239, 68, 68, 0.08)
    Note over C,S: 5. Desmontagem
    C->>S: COMPONENT_UNMOUNT
    S->>S: destroy() + cleanup salas
    end`} />

            <h3 className="text-lg font-semibold text-white mb-3">Tipos de Mensagem</h3>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 mb-6">
              <div className="bg-white/5 border border-white/10 rounded-xl overflow-hidden">
                <div className="px-4 py-2 bg-purple-500/10 border-b border-white/10">
                  <span className="text-xs font-semibold text-purple-300">Client → Server</span>
                </div>
                <div className="p-4">
                  <div className="space-y-1 text-xs font-mono text-gray-300">
                    {[
                      ['COMPONENT_MOUNT', 'Montar componente'],
                      ['COMPONENT_UNMOUNT', 'Desmontar'],
                      ['COMPONENT_REHYDRATE', 'Restaurar estado assinado'],
                      ['CALL_ACTION', 'Chamar acao no servidor'],
                      ['COMPONENT_PING', 'Heartbeat (30s)'],
                      ['AUTH', 'Autenticacao'],
                      ['ROOM_JOIN / ROOM_LEAVE', 'Entrar/sair de sala'],
                      ['FILE_UPLOAD_*', 'Upload de arquivos'],
                    ].map(([msg, desc]) => (
                      <div key={msg} className="flex items-baseline gap-2">
                        <span className="text-purple-400 shrink-0">{msg}</span>
                        <span className="text-gray-500">— {desc}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div className="bg-white/5 border border-white/10 rounded-xl overflow-hidden">
                <div className="px-4 py-2 bg-blue-500/10 border-b border-white/10">
                  <span className="text-xs font-semibold text-blue-300">Server → Client</span>
                </div>
                <div className="p-4">
                  <div className="space-y-1 text-xs font-mono text-gray-300">
                    {[
                      ['CONNECTION_ESTABLISHED', 'Conexao aberta (connectionId)'],
                      ['STATE_UPDATE', 'Estado completo (mount/rehydrate)'],
                      ['STATE_DELTA', 'Delta parcial (batched)'],
                      ['ACTION_RESPONSE', 'Resultado da acao (requestId)'],
                      ['COMPONENT_PONG', 'Resposta heartbeat'],
                      ['AUTH_RESPONSE', 'Resultado autenticacao'],
                      ['ROOM_EVENT / ROOM_JOINED', 'Eventos de sala'],
                      ['FILE_UPLOAD_PROGRESS', 'Progresso upload'],
                    ].map(([msg, desc]) => (
                      <div key={msg} className="flex items-baseline gap-2">
                        <span className="text-blue-400 shrink-0">{msg}</span>
                        <span className="text-gray-500">— {desc}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <InfoBox type="info">
              Mensagens sao enfileiradas num <Hl>batcher</Hl> — multiplos <Hl>setState()</Hl> na mesma acao
              resultam em um unico <Hl>STATE_DELTA</Hl> combinado. O estado e persistido automaticamente
              no <Hl>localStorage</Hl> do cliente (assinado com HMAC-SHA256).
              Em caso de reconexao, o estado e re-hidratado via <Hl>COMPONENT_REHYDRATE</Hl>.
            </InfoBox>
          </section>

          {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
          {/* ─── GRUPO: Packages ──────────────────────────────────── */}
          {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
          <hr className="border-white/10 my-16" />

          {/* ─── Package Architecture ────────────────────────────── */}
          <section id="packages" className="scroll-mt-24 mb-16">
            <h2 className="text-2xl font-bold text-white mb-5">Arquitetura de Packages</h2>
            <p className="text-gray-300 leading-relaxed mb-6">
              Live Components sao distribuidos como <strong className="text-white">packages independentes</strong> no monorepo <Hl>@fluxstack/live-*</Hl>.
              Cada package tem uma responsabilidade especifica, permitindo instalar somente o que voce precisa.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
              {[
                { pkg: '@fluxstack/live', desc: 'Core: LiveComponent base, Room System, Auth, State Management, Connection Manager', color: 'purple' },
                { pkg: '@fluxstack/live-elysia', desc: 'Adapter para Elysia.js — integra WebSocket handler com o server Elysia', color: 'blue' },
                { pkg: '@fluxstack/live-react', desc: 'React hooks: Live.use(), $field(), $state reativo, auto-reconnect', color: 'cyan' },
                { pkg: '@fluxstack/live-client', desc: 'Client core: protocolo WebSocket, state signing, reconnect logic', color: 'emerald' },
              ].map((item) => (
                <div key={item.pkg} className="bg-white/5 border border-white/10 rounded-xl p-5">
                  <h4 className={`font-mono text-sm font-semibold mb-1 ${
                    item.color === 'purple' ? 'text-purple-300' :
                    item.color === 'blue' ? 'text-blue-300' :
                    item.color === 'cyan' ? 'text-cyan-300' : 'text-emerald-300'
                  }`}>{item.pkg}</h4>
                  <p className="text-gray-400 text-sm leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>

            <CodeBlock
              title="Imports — Server vs Client"
              code={`// ─── Server (app/server/live/) ───────────────────
import { LiveComponent } from '@fluxstack/live'

// ─── Client (app/client/src/) ────────────────────
import { Live } from '@fluxstack/live-react'

// ─── Adapter (configuracao do server) ────────────
import { elysiaLive } from '@fluxstack/live-elysia'`}
            />

            <InfoBox type="info">
              <strong>publicActions (obrigatorio):</strong> Toda classe Live Component deve declarar <Hl>static publicActions = [&apos;action1&apos;, &apos;action2&apos;] as const</Hl>.
              Isso define explicitamente quais metodos o cliente pode chamar via WebSocket, garantindo seguranca por design.
            </InfoBox>
          </section>

          {/* ─── Installation ────────────────────────────────────── */}
          <section id="installation" className="scroll-mt-24 mb-16">
            <h2 className="text-2xl font-bold text-white mb-5">Instalacao</h2>
            <CodeBlock
              title="Terminal"
              language="bash"
              code={`# Instalar packages necessarios
bun add @fluxstack/live @fluxstack/live-elysia @fluxstack/live-react @fluxstack/live-client`}
            />
            <InfoBox type="tip">
              Para desenvolvimento local com o monorepo, use <Hl>bun link</Hl> para linkar os packages diretamente do source.
              O Vite resolve automaticamente para o TypeScript source quando o monorepo local e detectado.
            </InfoBox>
          </section>

          {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
          {/* ─── GRUPO: Framework Setup ──────────────────────────── */}
          {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
          <hr className="border-white/10 my-16" />

          {/* ─── Framework Setup (Tabs) ──────────────────────────── */}
          <section id="framework-setup" className="scroll-mt-24 mb-16">
            <h2 className="text-2xl font-bold text-white mb-2">Framework Setup</h2>
            <p className="text-gray-400 text-sm mb-6">
              Escolha seu framework server-side. O client React funciona com qualquer adapter.
            </p>

            {(() => {
              const frameworks = [
                { id: 'elysia', label: 'Elysia', subtitle: 'Bun', color: 'violet' },
                { id: 'express', label: 'Express', subtitle: 'Node.js', color: 'blue' },
                { id: 'fastify', label: 'Fastify', subtitle: 'Node.js', color: 'emerald' },
                { id: 'react', label: 'React', subtitle: 'Client', color: 'cyan' },
              ] as const

              return <FrameworkTabs frameworks={frameworks} />
            })()}
          </section>

          {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
          {/* ─── GRUPO: Primeiros Passos ───────────────────────────── */}
          {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
          <hr className="border-white/10 my-16" />

          {/* ─── Server + Client Component (side by side) ────────── */}
          <section id="server-component" className="scroll-mt-24 mb-16">
            <h2 className="text-2xl font-bold text-white mb-5">Primeiros Passos: Server + Client</h2>
            <p className="text-gray-300 leading-relaxed mb-6">
              Crie o componente no servidor (<Hl>app/server/live/</Hl>) e monte no frontend com <Hl>Live.use()</Hl>.
              O estado do servidor fica disponivel em <Hl>$state</Hl> e as acoes podem ser chamadas diretamente.
            </p>

            <div id="client-component" className="scroll-mt-24 grid grid-cols-1 lg:grid-cols-2 gap-3 items-start">
              <CodeBlock
                title="app/server/live/LiveCounter.ts"
                className=""
                code={`import { LiveComponent } from '@fluxstack/live'

export class LiveCounter extends LiveComponent<typeof LiveCounter.defaultState> {
  static componentName = 'LiveCounter'
  static publicActions = ['increment', 'decrement', 'reset'] as const

  static defaultState = {
    count: 0
  }

  // TypeScript hint para acesso direto
  declare count: number

  // Acoes chamadas pelo frontend
  async increment() {
    this.count++  // Auto-sync via Proxy!
    return { success: true, count: this.count }
  }

  async decrement() {
    this.count--
    return { success: true, count: this.count }
  }

  async reset() {
    this.count = 0
    return { success: true }
  }
}`}
              />
              <CodeBlock
                title="app/client/src/live/CounterDemo.tsx"
                className=""
                language="tsx"
                code={`import { Live } from '@fluxstack/live-react'
import { LiveCounter } from '@server/live/LiveCounter'

export function CounterDemo() {
  const counter = Live.use(LiveCounter)

  return (
    <div>
      <p>Status: {counter.$connected ? 'Online' : 'Offline'}</p>
      <p>Contagem: {counter.$state.count}</p>

      <button onClick={() => counter.increment()}>+</button>
      <button onClick={() => counter.decrement()}>-</button>
      <button onClick={() => counter.reset()}>Reset</button>
    </div>
  )
}`}
              />
            </div>

            <InfoBox type="tip">
              <strong>Reactive Proxy:</strong> Basta fazer <Hl>this.count++</Hl> e o estado sincroniza automaticamente.
              Nao e necessario chamar <Hl>setState()</Hl> para propriedades individuais.
            </InfoBox>
          </section>

          {/* ─── Result Demo ───────────────────────────────────────── */}
          <section id="result" className="scroll-mt-24 mb-16">
            <h2 className="text-2xl font-bold text-white mb-5">Resultado</h2>
            <p className="text-gray-300 leading-relaxed mb-3">
              Com os dois componentes acima (Server + Client), o resultado e um contador funcional com estado no servidor:
            </p>
            <CodeOrDemo
              files={[
                {
                  title: 'Server: app/server/live/LiveCounter.ts',
                  code: `import { LiveComponent } from '@fluxstack/live'

export class LiveCounter extends LiveComponent<typeof LiveCounter.defaultState> {
  static componentName = 'LiveCounter'
  static publicActions = ['increment', 'decrement', 'reset'] as const

  static defaultState = {
    count: 0
  }

  declare count: number

  async increment() {
    this.count++
    return { success: true, count: this.count }
  }

  async decrement() {
    this.count--
    return { success: true, count: this.count }
  }

  async reset() {
    this.count = 0
    return { success: true }
  }
}`
                },
                {
                  title: 'Client: app/client/src/live/CounterDemo.tsx',
                  language: 'tsx',
                  code: `import { Live } from '@fluxstack/live-react'
import { LiveCounter } from '@server/live/LiveCounter'

export function CounterDemo() {
  const counter = Live.use(LiveCounter)

  return (
    <div>
      <p>Status: {counter.$connected ? 'Online' : 'Offline'}</p>
      <p>Contagem: {counter.$state.count}</p>

      <button onClick={() => counter.increment()}>+</button>
      <button onClick={() => counter.decrement()}>-</button>
      <button onClick={() => counter.reset()}>Reset</button>
    </div>
  )
}`
                },
              ]}
              demo={
                <div>
                  <InteractiveCounterDemo />
                  <p className="text-gray-500 text-xs mt-2">
                    Ao clicar "+", o frontend envia <Hl>increment()</Hl> via WebSocket. O servidor executa <Hl>this.count++</Hl> e
                    o Proxy emite um <Hl>STATE_DELTA</Hl> de volta, re-renderizando automaticamente.
                  </p>
                </div>
              }
            />
          </section>

          {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
          {/* ─── GRUPO: Estado ─────────────────────────────────────── */}
          {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
          <hr className="border-white/10 my-16" />

          {/* ─── Direct Access + setState (side by side) ────────────── */}
          <section id="direct-access" className="scroll-mt-24 mb-16">
            <h2 className="text-2xl font-bold text-white mb-5">Gerenciamento de Estado</h2>
            <p className="text-gray-300 leading-relaxed mb-6">
              Duas formas de atualizar o estado no servidor: <strong className="text-white">acesso direto</strong> via Proxy (1 prop por vez)
              ou <strong className="text-white">setState</strong> para batch updates (multiplas props, 1 delta).
            </p>

            <div id="set-state" className="scroll-mt-24 grid grid-cols-1 lg:grid-cols-2 gap-3 items-start">
              <div>
                <h3 className="text-sm font-semibold text-purple-300 mb-2">Acesso Direto (1 prop = 1 delta)</h3>
                <CodeBlock className="" code={`// Declara a propriedade para TypeScript
declare count: number
declare message: string

// Acesso direto - auto-sync via Proxy
this.count++           // 1 STATE_DELTA emitido
this.message = 'Ola'   // 1 STATE_DELTA emitido`} />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-blue-300 mb-2">setState - Batch (N props = 1 delta)</h3>
                <CodeBlock className="" code={`// Uma unica emissao de STATE_DELTA para todas
this.setState({
  count: newCount,
  lastUpdatedBy: userId,
  updatedAt: new Date().toISOString()
})

// Com funcao para acessar estado anterior
this.setState(prev => ({
  count: prev.count + 1,
  lastUpdatedBy: userId
}))`} />
              </div>
            </div>

            <InfoBox type="warning">
              <strong>Performance:</strong> Cada acesso direto (<Hl>this.count++</Hl>) emite 1 <Hl>STATE_DELTA</Hl>.
              Para 3+ propriedades, use <Hl>setState()</Hl> para agrupar em um unico delta.
            </InfoBox>
          </section>

          {/* ─── setValue ──────────────────────────────────────────── */}
          <section id="set-value" className="scroll-mt-24 mb-16">
            <h2 className="text-2xl font-bold text-white mb-5">setValue (Generico)</h2>
            <p className="text-gray-300 leading-relaxed mb-3">
              Acao built-in que permite ao cliente setar qualquer chave sem definir uma acao customizada no servidor.
            </p>
            <CodeBlock code={`// O cliente pode setar qualquer chave do estado
await component.setValue({ key: 'count', value: 42 })`} />
          </section>

          {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
          {/* ─── GRUPO: Formularios ────────────────────────────────── */}
          {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
          <hr className="border-white/10 my-16" />

          {/* ─── Field Binding ─────────────────────────────────────── */}
          <section id="field-binding" className="scroll-mt-24 mb-16">
            <h2 className="text-2xl font-bold text-white mb-5">$field() - Form Binding</h2>
            <p className="text-gray-300 leading-relaxed mb-3">
              O helper <Hl>$field()</Hl> vincula campos de formulario ao estado do servidor com
              diferentes estrategias de sincronizacao:
            </p>
            <CodeOrDemo
              files={[
                {
                  title: 'Server: app/server/live/LiveForm.ts',
                  code: `import { LiveComponent } from '@fluxstack/live'

export class LiveForm extends LiveComponent<typeof LiveForm.defaultState> {
  static componentName = 'LiveForm'
  static publicActions = ['submit', 'reset'] as const
  static defaultState = {
    name: '',
    email: '',
    message: '',
    submitted: false,
    submittedAt: null as string | null
  }

  async submit() {
    const { name, email } = this.state
    if (!name || !email) throw new Error('Nome e email sao obrigatorios')

    this.setState({ submitted: true, submittedAt: new Date().toISOString() })
    return { success: true, data: { name, email } }
  }

  async reset() {
    this.setState({ name: '', email: '', submitted: false, submittedAt: null })
    return { success: true }
  }
}`
                },
                {
                  title: 'Client: app/client/src/live/FormDemo.tsx',
                  language: 'tsx',
                  code: `import { Live } from '@fluxstack/live-react'
import { LiveForm } from '@server/live/LiveForm'

export function FormDemo() {
  const form = Live.use(LiveForm)

  if (form.submitted) {
    return (
      <div>
        <p>Enviado! Nome: {form.name}, Email: {form.email}</p>
        <button onClick={() => form.reset()}>Resetar</button>
      </div>
    )
  }

  return (
    <div>
      {/* $field() retorna { name, value, onChange, onBlur }
         O spread {...} aplica tudo no input automaticamente.
         Equivalente a fazer manualmente:
         <input
           name="name"
           value={form.$state.name}
           onChange={(e) => { ... }}
           onBlur={() => { ... }}
         />
      */}

      {/* Sync ao sair do campo (blur) */}
      <label>Nome</label>
      <input {...form.$field('name', { syncOn: 'blur' })} />

      {/* Sync ao digitar com debounce de 500ms */}
      <label>Email</label>
      <input {...form.$field('email', { syncOn: 'change', debounce: 500 })} />

      <button onClick={async () => {
        await form.$sync()  // Forca sync pendente
        await form.submit() // Chama acao no servidor
      }}>
        Enviar
      </button>
    </div>
  )
}`
                },
              ]}
              demo={
                <div>
                  <p className="text-gray-300 text-sm mb-2">
                    Experimente: "Nome" sincroniza ao perder foco, "Email" sincroniza 500ms apos parar de digitar:
                  </p>
                  <InteractiveFormDemo />
                </div>
              }
            />
          </section>

          {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
          {/* ─── GRUPO: Multi-User ─────────────────────────────────── */}
          {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
          <hr className="border-white/10 my-16" />

          {/* ─── Rooms ─────────────────────────────────────────────── */}
          <section id="rooms" className="scroll-mt-24 mb-16">
            <h2 className="text-2xl font-bold text-white mb-5">Room System (Multi-User)</h2>
            <p className="text-gray-300 leading-relaxed mb-6">
              O sistema de <strong className="text-white">Rooms</strong> permite que multiplos usuarios sincronizem estado em tempo real.
              Componentes na mesma sala recebem eventos uns dos outros automaticamente.
            </p>

            <MermaidDiagram className="mb-6" chart={`graph LR
    subgraph Sala["Room: sala-geral"]
        direction TB
        A["User A<br/>LiveChat"]
        B["User B<br/>LiveChat"]
        C["User C<br/>LiveChat"]
    end

    subgraph Server["Server"]
        RM["Room Manager"]
    end

    A <-->|WebSocket| RM
    B <-->|WebSocket| RM
    C <-->|WebSocket| RM

    API["HTTP API<br/>/api/rooms/sala-geral/messages"] -->|emit| RM

    style Sala fill:#1e1b4b,stroke:#8b5cf6
    style Server fill:#0f172a,stroke:#4c1d95
    style API fill:#1e3a5f,stroke:#3b82f6`} />

            <CodeBlock
              title="Client: Conectar a uma sala"
              code={`const chat = Live.use(LiveChat, {
  room: 'sala-geral'  // Todos na mesma sala sincronizam
})

await chat.sendMessage({ text: 'Ola!' })`}
            />
          </section>

          {/* ─── Room Emit ─────────────────────────────────────────── */}
          <section id="room-emit" className="scroll-mt-24 mb-16">
            <h2 className="text-2xl font-bold text-white mb-5">Emitir Eventos para a Sala</h2>
            <CodeBlock
              title="Server: Emitir eventos"
              code={`async sendMessage(payload: { text: string }) {
  const message = { user: this.state.username, text: payload.text }

  // 1. Atualiza MEU estado (sincroniza com MEU frontend)
  this.setState({
    messages: [...this.state.messages, message]
  })

  // 2. Notifica OUTROS usuarios na sala
  this.$room('sala-id').emit('message:new', message)

  return { success: true }
}`}
            />
          </section>

          {/* ─── Room Listen ───────────────────────────────────────── */}
          <section id="room-listen" className="scroll-mt-24 mb-16">
            <h2 className="text-2xl font-bold text-white mb-5">Escutar Eventos de Outros</h2>
            <CodeBlock
              title="Server: Escutar eventos"
              code={`constructor(initialState, ws, options) {
  super(initialState, ws, options)

  // Recebe eventos de OUTROS usuarios
  this.$room('sala-id').on('message:new', (msg) => {
    this.setState({
      messages: [...this.state.messages, msg]
    })
  })
}`}
            />
          </section>

          {/* ─── Room Demo ─────────────────────────────────────────── */}
          <section id="room-demo" className="scroll-mt-24 mb-16">
            <h2 className="text-2xl font-bold text-white mb-5">Demo: Contadores Compartilhados</h2>
            <p className="text-gray-300 leading-relaxed mb-3">
              Os dois contadores abaixo estao na <strong className="text-white">mesma sala</strong>. Incremente um e veja o outro atualizar:
            </p>
            <CodeOrDemo
              files={[
                {
                  title: 'Server: app/server/live/LiveCounter.ts (com Room)',
                  code: `import { LiveComponent } from '@fluxstack/live'

export class LiveCounter extends LiveComponent<typeof LiveCounter.defaultState> {
  static componentName = 'LiveCounter'
  static publicActions = ['increment', 'decrement', 'reset'] as const
  static defaultState = { count: 0, lastUpdatedBy: null as string | null }

  constructor(initialState, ws, options) {
    super(initialState, ws, options)

    // Escuta eventos de OUTROS usuarios na sala
    this.onRoomEvent<{ count: number; userId: string }>('COUNT_CHANGED', (data) => {
      this.setState({ count: data.count, lastUpdatedBy: data.userId })
    })
  }

  async increment() {
    const newCount = this.state.count + 1
    // Atualiza MEU estado + notifica OUTROS na sala
    this.emitRoomEventWithState('COUNT_CHANGED',
      { count: newCount, userId: this.userId || 'anonymous' },
      { count: newCount, lastUpdatedBy: this.userId || 'anonymous' }
    )
    return { success: true, count: newCount }
  }
}`
                },
                {
                  title: 'Client: Duas instancias na mesma sala',
                  language: 'tsx',
                  code: `import { Live } from '@fluxstack/live-react'
import { LiveCounter } from '@server/live/LiveCounter'

// Duas instancias na mesma sala sincronizam automaticamente
const counterA = Live.use(LiveCounter, { room: 'docs-shared' })

const counterB = Live.use(LiveCounter, { room: 'docs-shared' })

// Incrementar counterA atualiza counterB e vice-versa`
                },
              ]}
              demo={
                <div>
                  <InteractiveSharedDemo />
                  <p className="text-gray-500 text-xs mt-2">
                    Abra esta pagina em outra aba. Ambas compartilham a sala <Hl>docs-shared</Hl> e sincronizam em tempo real.
                  </p>
                </div>
              }
            />
          </section>

          {/* ─── Cursors Demo ──────────────────────────────────────── */}
          <section id="cursors-demo" className="scroll-mt-24 mb-16">
            <h2 className="text-2xl font-bold text-white mb-5">Live Cursors</h2>
            <p className="text-gray-300 leading-relaxed mb-3">
              Exemplo real de Room Events: cada usuario transmite a posicao do mouse, e todos veem os cursores dos outros em tempo real.
              <strong className="text-white"> Abra em outra aba</strong> para testar.
            </p>
            <CodeOrDemo
              files={[
                {
                  title: 'Server: app/server/live/LiveCursors.ts',
                  code: `import { LiveComponent } from '@fluxstack/live'

export class LiveCursors extends LiveComponent<typeof LiveCursors.defaultState> {
  static componentName = 'LiveCursors'
  static publicActions = ['move'] as const
  static defaultState = {
    cursors: {} as Record<string, CursorData>,
    myId: '', myColor: '', myName: '',
  }

  constructor(initialState, ws, options) {
    super(initialState, ws, options)
    // Cada usuario recebe um ID, cor e nome aleatorio
    this.setState({ myId, myColor: color, myName: name })

    // Escuta movimento de OUTROS
    this.onRoomEvent('CURSOR_MOVE', (data) => {
      const cursors = { ...this.state.cursors }
      cursors[data.userId] = { x, y, color, name }
      this.setState({ cursors })
    })

    // Escuta saida
    this.onRoomEvent('CURSOR_LEAVE', (data) => {
      const cursors = { ...this.state.cursors }
      delete cursors[data.userId]
      this.setState({ cursors })
    })
  }

  async move(payload: { x: number; y: number }) {
    this.emitRoomEvent('CURSOR_MOVE', {
      userId: this.state.myId, ...payload,
      color: this.state.myColor, name: this.state.myName,
    })
  }

  destroy() {
    this.emitRoomEvent('CURSOR_LEAVE', { userId: this.state.myId })
    super.destroy()
  }
}`
                },
                {
                  title: 'Client: app/client/src/live/CursorsDemo.tsx',
                  language: 'tsx',
                  code: `import { Live } from '@fluxstack/live-react'
import { LiveCursors } from '@server/live/LiveCursors'

export function CursorsDemo() {
  const cursors = Live.use(LiveCursors, {
    room: 'global-cursors',
    persistState: false,
  })

  const handleMouseMove = (e) => {
    // Converte posicao para % relativa ao container
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100
    cursors.move({ x, y })
  }

  // Renderiza cursores dos outros usuarios
  {Object.entries(cursors.$state.cursors).map(([id, c]) => (
    <CursorIcon style={{ left: c.x+'%', top: c.y+'%' }}
      color={c.color} name={c.name} />
  ))}
}`
                },
              ]}
              demo={<CursorsDemo />}
            />
          </section>

          {/* ─── Room Flow ─────────────────────────────────────────── */}
          <section id="room-flow" className="scroll-mt-24 mb-16">
            <h2 className="text-2xl font-bold text-white mb-5">Fluxo de Eventos</h2>
            <MermaidDiagram chart={`sequenceDiagram
    participant A as User A
    participant S as LiveServer
    participant B as User B

    A->>S: CALL_ACTION: sendMessage("Ola!")

    rect rgba(124, 58, 237, 0.08)
    Note over S: Processa acao
    S->>S: 1. setState() para A
    S-->>A: ACTION_RESPONSE (resultado)
    S-->>A: STATE_DELTA (batched)
    end

    rect rgba(59, 130, 246, 0.08)
    Note over S: Room broadcast
    S->>S: 2. $room.emit('message:new')
    S->>S: 3. B.onRoomEvent() → setState()
    S-->>B: STATE_DELTA (batched)
    end

    Note over A,B: Ambos veem a mensagem`} />
          </section>

          {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
          {/* ─── GRUPO: Avancado ───────────────────────────────────── */}
          {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
          <hr className="border-white/10 my-16" />

          {/* ─── Server Tasks (Clock) ────────────────────────────────── */}
          <section id="server-tasks" className="scroll-mt-24 mb-16">
            <h2 className="text-2xl font-bold text-white mb-5">Server Tasks (Relogio)</h2>
            <p className="text-gray-300 leading-relaxed mb-3">
              O servidor pode executar <strong className="text-white">tarefas em background</strong> usando <Hl>setInterval</Hl> ou timers.
              O estado atualiza automaticamente no frontend via WebSocket. Exemplo: um relogio que roda no servidor e envia a hora a cada segundo.
            </p>
            <CodeOrDemo
              files={[
                {
                  title: 'Server: app/server/live/LiveClock.ts',
                  code: `import { LiveComponent } from '@fluxstack/live'

export class LiveClock extends LiveComponent<typeof LiveClock.defaultState> {
  static componentName = 'LiveClock'
  static publicActions = ['toggleTicking', 'setTimezone'] as const
  static defaultState = {
    time: '',
    date: '',
    timestamp: 0,
    timezone: 'America/Sao_Paulo',
    ticking: true,
  }

  private interval: ReturnType<typeof setInterval> | null = null

  constructor(initialState, ws, options) {
    super(initialState, ws, options)
    this.tick()           // Primeiro tick imediato
    this.startTicking()   // Inicia o setInterval
  }

  private tick() {
    const now = new Date()
    this.setState({
      time: now.toLocaleTimeString('pt-BR', {
        timeZone: this.state.timezone, hour12: false
      }),
      date: now.toLocaleDateString('pt-BR', {
        timeZone: this.state.timezone,
        weekday: 'long', year: 'numeric',
        month: 'long', day: 'numeric',
      }),
      timestamp: now.getTime(),
    })
  }

  private startTicking() {
    this.interval = setInterval(() => {
      if (this.state.ticking) this.tick()
    }, 1000)
  }

  async toggleTicking() {
    this.setState({ ticking: !this.state.ticking })
    return { success: true }
  }

  async setTimezone(payload: { timezone: string }) {
    this.setState({ timezone: payload.timezone })
    this.tick()
    return { success: true }
  }

  // IMPORTANTE: limpar o interval ao desconectar
  destroy() {
    if (this.interval) clearInterval(this.interval)
    super.destroy()
  }
}`
                },
                {
                  title: 'Client: app/client/src/live/ClockDemo.tsx',
                  language: 'tsx',
                  code: `import { Live } from '@fluxstack/live-react'
import { LiveClock } from '@server/live/LiveClock'

export function ClockDemo() {
  const clock = Live.use(LiveClock, { persistState: false })

  return (
    <div>
      <p>{clock.$state.time}</p>
      <p>{clock.$state.date}</p>

      <button onClick={() => clock.toggleTicking()}>
        {clock.$state.ticking ? 'Pausar' : 'Retomar'}
      </button>

      <select
        value={clock.$state.timezone}
        onChange={(e) => clock.setTimezone({
          timezone: e.target.value
        })}
      >
        <option value="America/Sao_Paulo">Brasil</option>
        <option value="America/New_York">New York</option>
        <option value="Europe/London">London</option>
        <option value="Asia/Tokyo">Tokyo</option>
      </select>
    </div>
  )
}`
                },
              ]}
              demo={<ClockDemo />}
            />
            <InfoBox type="warning">
              <strong>Cleanup obrigatorio:</strong> Sempre limpe timers/intervals no <Hl>destroy()</Hl>.
              Sem isso, o interval continua rodando mesmo apos o usuario desconectar, causando memory leak no servidor.
            </InfoBox>
          </section>

          {/* ─── Lifecycle ─────────────────────────────────────────── */}
          <section id="lifecycle" className="scroll-mt-24 mb-16">
            <h2 className="text-2xl font-bold text-white mb-5">Ciclo de Vida</h2>

            <MermaidDiagram className="mb-6" chart={`stateDiagram-v2
    [*] --> Conexao: Live.use()
    Conexao --> Montagem: CONNECTION_ESTABLISHED
    Montagem --> Ativo: COMPONENT_MOUNT → STATE_UPDATE
    Ativo --> Ativo: CALL_ACTION / STATE_DELTA
    Ativo --> Destruicao: COMPONENT_UNMOUNT
    Destruicao --> [*]: destroy()

    Ativo --> Reconexao: WS desconecta
    Reconexao --> Montagem: COMPONENT_REHYDRATE (estado assinado)

    Ativo --> Heartbeat: PING (30s)
    Heartbeat --> Ativo: PONG`} />

            <div className="space-y-4 mb-4">
              {[
                { n: '1', t: 'Conexao', d: 'Live.use() abre WebSocket. Server envia CONNECTION_ESTABLISHED com connectionId.' },
                { n: '2', t: 'Montagem', d: 'Client envia COMPONENT_MOUNT. Server cria instancia, valida auth, roda onMount(), assina estado e envia STATE_UPDATE.' },
                { n: '3', t: 'Ativo', d: 'Client envia CALL_ACTION com requestId. Server valida (auth → Zod → rate limit), executa, envia ACTION_RESPONSE + STATE_DELTA (batched).' },
                { n: '4', t: 'Heartbeat', d: 'A cada 30s o client envia COMPONENT_PING. Server responde COMPONENT_PONG. Se falhar, client tenta reconectar.' },
                { n: '5', t: 'Reconexao', d: 'Client envia COMPONENT_REHYDRATE com estado assinado. Server valida HMAC-SHA256 + idade (24h max) e restaura ou rejeita.' },
                { n: '6', t: 'Destruicao', d: 'Client envia COMPONENT_UNMOUNT. Server chama destroy() para cleanup (salas, timers, subscriptions).' },
              ].map(({ n, t, d }) => (
                <div key={n} className="flex gap-4 items-start">
                  <div className="w-8 h-8 rounded-full bg-purple-500/20 border border-purple-500/30 flex items-center justify-center text-purple-300 text-sm font-bold shrink-0">{n}</div>
                  <div>
                    <h4 className="text-white font-semibold text-sm mb-0.5">{t}</h4>
                    <p className="text-gray-400 text-sm leading-relaxed">{d}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* ─── Constructor ───────────────────────────────────────── */}
          <section id="constructor" className="scroll-mt-24 mb-16">
            <h2 className="text-2xl font-bold text-white mb-5">Constructor & Destroy</h2>
            <CodeBlock
              title="Exemplo completo"
              code={`export class LiveChat extends LiveComponent<typeof LiveChat.defaultState> {
  static componentName = 'LiveChat'
  static defaultState = { messages: [] as string[] }

  // Constructor SO necessario para:
  //   - Subscrever a eventos de sala
  //   - Logica de inicializacao customizada
  constructor(initialState, ws, options) {
    super(initialState, ws, options)
    this.$room('chat').on('new_msg', (msg) => {
      this.setState({ messages: [...this.state.messages, msg] })
    })
  }

  // Cleanup ao desconectar
  destroy() {
    super.destroy()  // SEMPRE chamar super.destroy()
  }
}`}
            />
            <InfoBox type="tip">
              Se o componente nao precisa de eventos de sala ou logica customizada,
              o constructor pode ser <strong>omitido</strong>. A classe base faz o merge automaticamente.
            </InfoBox>
          </section>

          {/* ─── State Signing ─────────────────────────────────────── */}
          <section id="state-signing" className="scroll-mt-24 mb-16">
            <h2 className="text-2xl font-bold text-white mb-5">Assinatura de Estado</h2>
            <p className="text-gray-300 leading-relaxed mb-6">
              O estado de cada componente e <strong className="text-white">assinado com HMAC-SHA256</strong> antes de ser persistido no <Hl>localStorage</Hl> do cliente.
              Isso garante que o estado nao pode ser adulterado — se alguem modificar o JSON no navegador, a assinatura invalida e o servidor rejeita o estado.
            </p>

            <MermaidDiagram className="mb-6" chart={`sequenceDiagram
    participant C as Cliente
    participant LS as localStorage
    participant S as Servidor

    Note over S: Estado muda
    S->>S: HMAC-SHA256(estado, chave_secreta)
    S-->>C: STATE_DELTA + assinatura

    Note over C: Persistencia
    C->>LS: Salva { data, signature, timestamp, version }

    Note over C,S: Reconexao (ex: F5)
    C->>LS: Le estado assinado
    C->>S: COMPONENT_REHYDRATE + estado assinado

    rect rgba(16, 185, 129, 0.1)
    Note over S: Validacao
    S->>S: 1. Verifica idade (max 24h)
    S->>S: 2. Recalcula HMAC
    S->>S: 3. Compara assinaturas (constant-time)
    end

    alt Assinatura valida
        S-->>C: Restaura estado anterior
    else Assinatura invalida / expirada
        S-->>C: Rejeita → monta estado fresh
    end`} />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
              {[
                { icon: '\uD83D\uDD10', title: 'HMAC-SHA256', desc: 'Cada estado e assinado com uma chave secreta do servidor. Impossivel falsificar sem a chave.' },
                { icon: '\uD83D\uDD04', title: 'Key Rotation', desc: 'A chave rotaciona automaticamente a cada 7 dias. Chaves antigas sao mantidas para validar estados recentes.' },
                { icon: '\u23F1\uFE0F', title: 'Expiracao 24h', desc: 'Estados assinados expiram apos 24 horas. Reconexoes apos esse prazo iniciam do zero.' },
              ].map((card) => (
                <div key={card.title} className="bg-white/5 border border-white/10 rounded-xl p-5">
                  <div className="text-2xl mb-2">{card.icon}</div>
                  <h4 className="text-white font-semibold text-sm mb-1">{card.title}</h4>
                  <p className="text-gray-400 text-sm leading-relaxed">{card.desc}</p>
                </div>
              ))}
            </div>

            <h3 className="text-lg font-semibold text-white mb-3">O que e salvo no localStorage?</h3>
            <CodeBlock
              title="Estrutura do estado assinado"
              code={`{
  "data": { "count": 42, "name": "João" },  // Estado real
  "signature": "a1b2c3...f6e5d4",           // HMAC-SHA256 hex
  "timestamp": 1707912345678,                // Quando foi assinado
  "componentId": "LiveCounter-abc123",       // Qual componente
  "version": 5,                              // Versao do estado
  "keyId": "k8f3a1b2",                       // ID da chave usada
  "compressed": true                         // Comprimido com gzip (> 1KB)
}`}
              language="json"
            />

            <h3 className="text-lg font-semibold text-white mt-8 mb-3">Fluxo de validacao no servidor</h3>
            <div className="space-y-3 mb-6">
              {[
                { n: '1', t: 'Idade', d: 'Rejeita se o estado tem mais de 24 horas.' },
                { n: '2', t: 'Chave', d: 'Identifica qual chave assinou (keyId). Suporta rotacao — mantem ultimas 5 chaves.' },
                { n: '3', t: 'HMAC', d: 'Recalcula a assinatura e compara com constant-time equals (previne timing attacks).' },
                { n: '4', t: 'Resultado', d: 'Valido → restaura estado. Invalido → descarta e monta componente do zero.' },
              ].map(({ n, t, d }) => (
                <div key={n} className="flex gap-4 items-start">
                  <div className="w-8 h-8 rounded-full bg-purple-500/20 border border-purple-500/30 flex items-center justify-center text-purple-300 text-sm font-bold shrink-0">{n}</div>
                  <div>
                    <h4 className="text-white font-semibold text-sm mb-0.5">{t}</h4>
                    <p className="text-gray-400 text-sm leading-relaxed">{d}</p>
                  </div>
                </div>
              ))}
            </div>

            <h3 className="text-lg font-semibold text-white mb-3">Controle via <Hl>persistState</Hl></h3>
            <CodeBlock
              code={`// Habilitado por padrao — estado persiste e re-hidrata
const counter = Live.use(LiveCounter)

// Desabilitado — estado sempre comeca do zero
const clock = Live.use(LiveClock, { persistState: false })`}
            />

            <InfoBox type="tip">
              Use <Hl>{'persistState: false'}</Hl> para componentes que nao faz sentido restaurar,
              como relogios, cursores ou dados que mudam muito rapido.
            </InfoBox>
          </section>

          {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
          {/* ─── GRUPO: Horizontal Scaling ──────────────────────────── */}
          {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
          <hr className="border-white/10 my-16" />

          {/* ─── Cluster Overview ──────────────────────────────────── */}
          <section id="cluster-overview" className="scroll-mt-24 mb-16">
            <h2 className="text-2xl font-bold text-white mb-5">Horizontal Scaling (Cluster)</h2>
            <p className="text-gray-300 leading-relaxed mb-6">
              Quando voce roda multiplas instancias do servidor atras de um load balancer, <strong className="text-white">singletons precisam de coordenacao</strong> —
              apenas um servidor deve possuir a instancia real, e os outros devem atuar como proxies transparentes.
              O <Hl>cluster adapter</Hl> resolve isso automaticamente.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
              {[
                { icon: '\uD83D\uDD12', title: 'Singleton Ownership', desc: 'Claim atomico via Redis SET NX EX. Primeiro servidor ganha, outros criam proxies transparentes.' },
                { icon: '\uD83D\uDD00', title: 'Action Forwarding', desc: 'Acoes em proxies sao encaminhadas ao owner via Redis pub/sub. Resultado retorna ao cliente original.' },
                { icon: '\uD83D\uDEE1\uFE0F', title: 'Failover Automatico', desc: 'Se o owner crashar, o claim expira (TTL). Proximo servidor assume e recupera estado do Redis.' },
              ].map((card) => (
                <div key={card.title} className="bg-white/5 border border-white/10 rounded-xl p-5">
                  <div className="text-2xl mb-2">{card.icon}</div>
                  <h4 className="text-white font-semibold text-sm mb-1">{card.title}</h4>
                  <p className="text-gray-400 text-sm leading-relaxed">{card.desc}</p>
                </div>
              ))}
            </div>

            <h3 className="text-sm font-semibold text-purple-300 mb-3">Arquitetura Multi-Servidor</h3>
            <MermaidDiagram className="mb-6" chart={`graph TB
    LB["Load Balancer"] --> SA["Server A<br/>(owner)"]
    LB --> SB["Server B<br/>(proxy)"]

    subgraph SA_sub["Server A"]
        direction TB
        CS["CounterSingleton<br/>state: count=5"]
        WS1["ws1, ws2<br/>(clients)"]
        CS --- WS1
    end

    subgraph SB_sub["Server B"]
        direction TB
        RP["RemoteProxy<br/>lastState: count=5"]
        WS2["ws3, ws4<br/>(clients)"]
        RP --- WS2
    end

    SA ---|"pub/sub + state mirror"| Redis["Redis"]
    SB ---|"pub/sub + state mirror"| Redis

    style SA_sub fill:#1e1b4b,stroke:#8b5cf6
    style SB_sub fill:#1e1b4b,stroke:#4c1d95
    style Redis fill:#1e3a5f,stroke:#3b82f6
    style LB fill:#0f172a,stroke:#a78bfa`} />

            <h3 className="text-sm font-semibold text-blue-300 mb-3">Fluxo de Comunicacao</h3>
            <MermaidDiagram className="mb-6" chart={`sequenceDiagram
    participant C1 as Client (Server A)
    participant A as Server A (Owner)
    participant R as Redis
    participant B as Server B (Proxy)
    participant C2 as Client (Server B)

    Note over A,B: 1. Claim de Singleton
    A->>R: SET NX singleton:Counter = "instA:id" (TTL 30s)
    R-->>A: OK (owner!)
    B->>R: SET NX singleton:Counter
    R-->>B: null (ja existe)
    B->>R: GET singleton:Counter
    R-->>B: "instA:id"
    Note over B: Cria RemoteProxy

    Note over A,B: 2. Action Forwarding
    C2->>B: CALL_ACTION: increment
    B->>R: PUBLISH actions:instA (request)
    R->>A: action_request
    A->>A: Verifica ownership + executa
    A->>R: PUBLISH actions:instB (response)
    R->>B: action_response
    B-->>C2: ACTION_RESPONSE

    Note over A,B: 3. State Delta Broadcasting
    A->>A: setState({count: 6})
    A->>R: PUBLISH delta channel
    A-->>C1: STATE_DELTA
    R->>B: delta message
    B-->>C2: STATE_DELTA`} />

            <InfoBox type="info">
              <strong>Zero mudancas no codigo:</strong> Componentes e clientes nao precisam saber sobre o cluster.
              O adapter funciona como uma camada transparente — basta adicionar a opcao <Hl>cluster</Hl> no <Hl>LiveServer</Hl>.
            </InfoBox>
          </section>

          {/* ─── Cluster Setup ─────────────────────────────────────── */}
          <section id="cluster-setup" className="scroll-mt-24 mb-16">
            <h2 className="text-2xl font-bold text-white mb-5">Setup com Redis</h2>
            <p className="text-gray-300 leading-relaxed mb-6">
              O <Hl>RedisClusterAdapter</Hl> usa <Hl>ioredis</Hl> para coordenacao via Redis. Basta instalar e configurar:
            </p>

            <CodeBlock
              title="Instalacao"
              language="bash"
              code={`bun add @fluxstack/live-redis ioredis`}
            />

            <h3 className="text-sm font-semibold text-purple-300 mt-6 mb-2">Apenas Cluster (Singletons)</h3>
            <CodeBlock
              title="server.ts — Cluster adapter"
              code={`import { Elysia } from 'elysia'
import Redis from 'ioredis'
import { LiveServer } from '@fluxstack/live'
import { ElysiaTransport } from '@fluxstack/live-elysia'
import { RedisClusterAdapter } from '@fluxstack/live-redis'
import { join } from 'path'
import { liveComponentClasses } from './components/auto-generated-components'

const app = new Elysia()
const redis = new Redis(process.env.REDIS_URL)

const server = new LiveServer({
  transport: new ElysiaTransport(app),
  componentsPath: join(import.meta.dir, 'components'),
  components: liveComponentClasses,
  cluster: new RedisClusterAdapter({ redis }),
})

await server.start()
app.listen(3000)`}
            />

            <h3 className="text-sm font-semibold text-blue-300 mt-6 mb-2">Cluster + Room Scaling</h3>
            <CodeBlock
              title="server.ts — Setup completo"
              code={`import Redis from 'ioredis'
import { LiveServer } from '@fluxstack/live'
import { ElysiaTransport } from '@fluxstack/live-elysia'
import { RedisClusterAdapter, RedisRoomAdapter } from '@fluxstack/live-redis'
import { join } from 'path'
import { liveComponentClasses } from './components/auto-generated-components'

const redis = new Redis(process.env.REDIS_URL)

const server = new LiveServer({
  transport: new ElysiaTransport(app),
  componentsPath: join(import.meta.dir, 'components'),
  components: liveComponentClasses,
  roomPubSub: new RedisRoomAdapter({ redis }),    // Room events cross-instance
  cluster: new RedisClusterAdapter({ redis }),     // Singleton coordination
})`}
            />

            <InfoBox type="tip">
              O <Hl>RedisClusterAdapter</Hl> cria automaticamente uma conexao <Hl>subscriber</Hl> duplicada para pub/sub
              (ioredis exige conexoes separadas para subscribe). Voce pode passar uma instancia customizada via <Hl>subscriber</Hl> option.
            </InfoBox>
          </section>

          {/* ─── Cluster Keys & Config ─────────────────────────────── */}
          <section id="cluster-keys" className="scroll-mt-24 mb-16">
            <h2 className="text-2xl font-bold text-white mb-5">Redis Keys & Configuracao</h2>

            <h3 className="text-lg font-semibold text-white mb-3">Chaves Redis</h3>
            <div className="bg-white/5 border border-white/10 rounded-xl overflow-hidden mb-6">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/10">
                    <th className="text-left px-4 py-3 text-gray-400 font-medium text-xs">Key Pattern</th>
                    <th className="text-left px-4 py-3 text-gray-400 font-medium text-xs">TTL</th>
                    <th className="text-left px-4 py-3 text-gray-400 font-medium text-xs">Descricao</th>
                  </tr>
                </thead>
                <tbody className="text-gray-300 text-xs">
                  {[
                    ['singleton:{name}', '30s', 'Claim de ownership (SET NX atomico)'],
                    ['singleton-state:{name}', '1h', 'Espelho de estado (sobrevive crash)'],
                    ['state:{componentId}', '1h', 'Snapshot de estado por componente'],
                    ['delta (channel)', '-', 'Pub/sub de state deltas (global)'],
                    ['actions:{instanceId} (channel)', '-', 'Action forwarding (por instancia)'],
                  ].map(([key, ttl, desc]) => (
                    <tr key={key} className="border-b border-white/10 last:border-0">
                      <td className="px-4 py-2.5 font-mono text-purple-300">{`fluxstack:cluster:${key}`}</td>
                      <td className="px-4 py-2.5 text-amber-300">{ttl}</td>
                      <td className="px-4 py-2.5">{desc}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <h3 className="text-lg font-semibold text-white mb-3">Opcoes de Configuracao</h3>
            <CodeBlock
              title="RedisClusterAdapterOptions"
              code={`new RedisClusterAdapter({
  redis,                          // ioredis client (obrigatorio)
  subscriber: subscriberRedis,    // client separado para subscriptions (opcional, auto-criado)
  prefix: 'fluxstack:cluster:',   // prefixo de chaves Redis (padrao)
  stateTtl: 3600,                 // TTL do espelho de estado em segundos (padrao: 1h)
  singletonTtl: 30,               // TTL do claim de singleton em segundos (padrao: 30s)
  heartbeatInterval: 10_000,      // intervalo do heartbeat em ms (padrao: 10s)
  actionTimeout: 5_000,           // timeout de action forwarding em ms (padrao: 5s)
})`}
            />

            <InfoBox type="warning">
              <strong>singletonTtl</strong> deve ser maior que <strong>heartbeatInterval</strong>.
              Se o heartbeat nao conseguir renovar o claim antes do TTL expirar, outro servidor pode assumir ownership indevidamente.
              O padrao (30s TTL, 10s heartbeat) da 3 tentativas de renovacao.
            </InfoBox>
          </section>

          {/* ─── Cluster Failover ──────────────────────────────────── */}
          <section id="cluster-failover" className="scroll-mt-24 mb-16">
            <h2 className="text-2xl font-bold text-white mb-5">Failover & Split-Brain Protection</h2>
            <p className="text-gray-300 leading-relaxed mb-6">
              O cluster adapter implementa <strong className="text-white">3 camadas de protecao</strong> contra split-brain
              e garante recuperacao automatica em caso de crash do owner.
            </p>

            <h3 className="text-sm font-semibold text-purple-300 mb-3">Cenario: Owner Crashou</h3>
            <MermaidDiagram className="mb-6" chart={`sequenceDiagram
    participant A as Server A (Owner)
    participant R as Redis
    participant B as Server B (Proxy)

    Note over A: CRASH!
    A-xA: Processo morreu

    Note over R: TTL de 30s expira
    R->>R: DEL singleton:Counter (auto)

    Note over B: Novo cliente monta Counter
    B->>R: SET NX singleton:Counter = "instB:id"
    R-->>B: OK (novo owner!)

    B->>R: GET singleton-state:Counter
    R-->>B: {count: 42} (estado espelhado)
    Note over B: Cria singleton local com estado recuperado

    Note over B: Servindo normalmente`} />

            <h3 className="text-lg font-semibold text-white mt-8 mb-3">3 Camadas de Protecao</h3>
            <div className="space-y-4 mb-6">
              {[
                {
                  n: '1',
                  t: 'Action Guard',
                  d: 'Antes de executar uma acao encaminhada, o owner verifica no Redis se ainda possui o claim. Se perdeu ownership, rejeita com OWNERSHIP_LOST.',
                },
                {
                  n: '2',
                  t: 'Heartbeat Verification',
                  d: 'A cada 10s, o owner faz GET no Redis para verificar se o claim ainda e dele antes de renovar (EXPIRE). Se outro servidor assumiu, detecta imediatamente.',
                },
                {
                  n: '3',
                  t: 'Ownership Lost Callback',
                  d: 'Quando split-brain e detectado, o adapter notifica o ComponentRegistry. O singleton local e destruido, estado final salvo, e clientes recebem erro OWNERSHIP_LOST.',
                },
              ].map(({ n, t, d }) => (
                <div key={n} className="flex gap-4 items-start">
                  <div className="w-8 h-8 rounded-full bg-purple-500/20 border border-purple-500/30 flex items-center justify-center text-purple-300 text-sm font-bold shrink-0">{n}</div>
                  <div>
                    <h4 className="text-white font-semibold text-sm mb-0.5">{t}</h4>
                    <p className="text-gray-400 text-sm leading-relaxed">{d}</p>
                  </div>
                </div>
              ))}
            </div>

            <h3 className="text-sm font-semibold text-blue-300 mb-3">Fluxo de Heartbeat</h3>
            <MermaidDiagram className="mb-6" chart={`flowchart TD
    HB["Heartbeat (10s)"] --> GET["GET singleton:Counter"]
    GET --> CHECK{Valor no Redis?}

    CHECK -->|"null (expirou)"| RECLAIM["SET NX (tentar re-claim)"]
    RECLAIM -->|OK| RENEW["Claim renovado"]
    RECLAIM -->|null| LOST["Ownership Lost!"]

    CHECK -->|"instA:id (meu)"| EXPIRE["EXPIRE 30s (renovar TTL)"]
    EXPIRE --> OK["Continua servindo"]

    CHECK -->|"instB:id (outro)"| LOST
    LOST --> SAVE["Salva estado final"]
    SAVE --> NOTIFY["Notifica clientes (ERROR)"]
    NOTIFY --> DESTROY["Destroi singleton local"]

    style LOST fill:#7f1d1d,stroke:#ef4444,color:#fecaca
    style OK fill:#14532d,stroke:#22c55e,color:#dcfce7
    style RENEW fill:#14532d,stroke:#22c55e,color:#dcfce7`} />

            <InfoBox type="info">
              <strong>Estado espelhado:</strong> O estado e salvo no Redis com a chave <Hl>singleton-state:{'{{name}}'}</Hl> (TTL 1h),
              independente do claim (TTL 30s). Isso garante que mesmo apos o crash + expiracao do claim,
              o proximo owner pode recuperar o ultimo estado conhecido.
            </InfoBox>
          </section>

          {/* ─── Custom Adapter ────────────────────────────────────── */}
          <section id="cluster-custom" className="scroll-mt-24 mb-16">
            <h2 className="text-2xl font-bold text-white mb-5">Custom Adapter</h2>
            <p className="text-gray-300 leading-relaxed mb-6">
              Implemente a interface <Hl>IClusterAdapter</Hl> para usar um backend diferente (ex: NATS, Kafka, etcd):
            </p>

            <CodeBlock
              title="custom-adapter.ts"
              code={`import type { IClusterAdapter, ClusterActionRequest, ClusterActionResponse, ClusterDeltaHandler, ClusterComponentState } from '@fluxstack/live'

class NatsClusterAdapter implements IClusterAdapter {
  readonly instanceId: string

  constructor() {
    this.instanceId = \`inst-\${Date.now()}\`
  }

  // ── State Mirror ──────────────────────────
  async saveState(componentId: string, componentName: string, state: any): Promise<void> { /* ... */ }
  async loadState(componentId: string): Promise<ClusterComponentState | null> { /* ... */ }
  async deleteState(componentId: string): Promise<void> { /* ... */ }

  // ── Singleton State (sobrevive crash) ─────
  async saveSingletonState(componentName: string, state: any): Promise<void> { /* ... */ }
  async loadSingletonState(componentName: string): Promise<any | null> { /* ... */ }

  // ── Delta Pub/Sub ─────────────────────────
  async publishDelta(componentId: string, componentName: string, delta: any): Promise<void> { /* ... */ }
  onDelta(handler: ClusterDeltaHandler): void { /* ... */ }

  // ── Singleton Coordination ────────────────
  async claimSingleton(componentName: string, componentId: string): Promise<boolean> { /* ... */ }
  async getSingletonOwner(componentName: string): Promise<{ instanceId: string; componentId: string } | null> { /* ... */ }
  async releaseSingleton(componentName: string): Promise<void> { /* ... */ }
  async verifySingletonOwnership(componentName: string): Promise<boolean> { /* ... */ }
  onOwnershipLost(handler: (componentName: string) => void): void { /* ... */ }

  // ── Action Forwarding ─────────────────────
  async forwardAction(request: ClusterActionRequest): Promise<ClusterActionResponse> { /* ... */ }
  onActionForward(handler: (req: ClusterActionRequest) => Promise<ClusterActionResponse>): void { /* ... */ }

  // ── Lifecycle ─────────────────────────────
  async start(): Promise<void> { /* ... */ }
  async shutdown(): Promise<void> { /* ... */ }
}`}
            />

            <CodeBlock
              title="Usando o custom adapter"
              code={`const server = new LiveServer({
  transport: new ElysiaTransport(app),
  componentsPath: join(import.meta.dir, 'components'),
  components: liveComponentClasses,
  cluster: new NatsClusterAdapter(),
})`}
            />

            <InfoBox type="tip">
              Os tipos <Hl>IClusterAdapter</Hl>, <Hl>ClusterActionRequest</Hl>, <Hl>ClusterActionResponse</Hl> e <Hl>ClusterDeltaHandler</Hl> sao
              exportados diretamente de <Hl>@fluxstack/live</Hl>. Nao e necessario importar do package Redis.
            </InfoBox>
          </section>

          {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
          {/* ─── GRUPO: Referencia ─────────────────────────────────── */}
          {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
          <hr className="border-white/10 my-16" />

          {/* ─── Client API ────────────────────────────────────────── */}
          <section id="client-api" className="scroll-mt-24 mb-16">
            <h2 className="text-2xl font-bold text-white mb-5">Client API</h2>
            <div className="bg-white/5 border border-white/10 rounded-xl overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/10">
                    <th className="text-left px-4 py-3 text-gray-400 font-medium">Propriedade</th>
                    <th className="text-left px-4 py-3 text-gray-400 font-medium">Descricao</th>
                  </tr>
                </thead>
                <tbody className="text-gray-300">
                  {[
                    ['$state', 'Objeto reativo com o estado do servidor'],
                    ['$connected', 'Boolean - WebSocket conectado'],
                    ['$loading', 'Boolean - acao em execucao'],
                    ['$field(key, opts)', 'Binding de campo (blur/change/debounce)'],
                    ['$sync()', 'Forca sync do estado local com o servidor'],
                    ['action()', 'Chama acao definida no servidor'],
                    ['setValue({ key, value })', 'Seta qualquer chave do estado'],
                  ].map(([p, d]) => (
                    <tr key={p} className="border-b border-white/10 last:border-0">
                      <td className="px-4 py-2.5 font-mono text-purple-300 text-xs">{p}</td>
                      <td className="px-4 py-2.5 text-xs">{d}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* ─── Server API ────────────────────────────────────────── */}
          <section id="server-api" className="scroll-mt-24 mb-16">
            <h2 className="text-2xl font-bold text-white mb-5">Server API</h2>
            <div className="bg-white/5 border border-white/10 rounded-xl overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/10">
                    <th className="text-left px-4 py-3 text-gray-400 font-medium">Propriedade</th>
                    <th className="text-left px-4 py-3 text-gray-400 font-medium">Descricao</th>
                  </tr>
                </thead>
                <tbody className="text-gray-300">
                  {[
                    ['static publicActions', 'Lista de acoes que o cliente pode chamar'],
                    ['static defaultState', 'Estado inicial do componente'],
                    ['this.prop', 'Acesso direto via Proxy (auto-sync)'],
                    ['this.state.prop', 'Acesso via state object (Proxy)'],
                    ['this.setState(obj)', 'Batch update - 1 delta para N props'],
                    ['this.setState(fn)', 'Update funcional (estado anterior)'],
                    ['this.$room(id).join()', 'Entrar em uma sala'],
                    ['this.$room(id).leave()', 'Sair de uma sala'],
                    ['this.$room(id).emit()', 'Emitir evento (exceto self)'],
                    ['this.$room(id).on()', 'Escutar eventos de outros'],
                    ['this.$rooms', 'Lista de salas do componente'],
                    ['this.destroy()', 'Cleanup ao desconectar'],
                  ].map(([p, d]) => (
                    <tr key={p} className="border-b border-white/10 last:border-0">
                      <td className="px-4 py-2.5 font-mono text-purple-300 text-xs">{p}</td>
                      <td className="px-4 py-2.5 text-xs">{d}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <h3 className="text-lg font-semibold text-white mt-8 mb-3">LiveServer Options</h3>
            <div className="bg-white/5 border border-white/10 rounded-xl overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/10">
                    <th className="text-left px-4 py-3 text-gray-400 font-medium">Opcao</th>
                    <th className="text-left px-4 py-3 text-gray-400 font-medium">Descricao</th>
                  </tr>
                </thead>
                <tbody className="text-gray-300">
                  {[
                    ['transport', 'Transport adapter (Elysia, Express ou Fastify) — obrigatorio'],
                    ['componentsPath', 'Pasta para auto-discovery (gera auto-generated-components.ts)'],
                    ['components', 'Array de classes LiveComponent para registro estatico (prod builds)'],
                    ['wsPath', 'Endpoint WebSocket (padrao: /api/live/ws)'],
                    ['httpPrefix', 'Prefixo das rotas HTTP de monitoramento'],
                    ['debug', 'Ativa logs detalhados de discovery e mensagens'],
                    ['rooms', 'Array de classes LiveRoom para registrar'],
                    ['cluster', 'IClusterAdapter para scaling horizontal (singletons)'],
                    ['roomPubSub', 'IRoomPubSubAdapter para rooms cross-instance'],
                    ['allowedOrigins', 'Lista de origens permitidas (CSRF)'],
                    ['rateLimitMaxTokens', 'Tokens maximos do rate limiter (padrao: 100)'],
                    ['rateLimitRefillRate', 'Tokens recarregados por segundo (padrao: 10)'],
                  ].map(([p, d]) => (
                    <tr key={p} className="border-b border-white/10 last:border-0">
                      <td className="px-4 py-2.5 font-mono text-purple-300 text-xs">{p}</td>
                      <td className="px-4 py-2.5 text-xs">{d}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* ─── Rules ─────────────────────────────────────────────── */}
          <section id="rules" className="scroll-mt-24 mb-16">
            <h2 className="text-2xl font-bold text-white mb-5">Regras e Boas Praticas</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-8">
              <div className="bg-emerald-500/5 border border-emerald-500/20 rounded-xl p-6">
                <h4 className="text-emerald-300 font-semibold mb-3">SEMPRE</h4>
                <ul className="space-y-1.5 text-xs text-gray-300">
                  {[
                    ['static componentName', 'igual ao nome da classe'],
                    ['static publicActions', 'lista de acoes disponiveis ao cliente'],
                    ['static defaultState', 'dentro da classe'],
                    ['declare', 'para propriedades de state'],
                    ['super.destroy()', 'ao sobrescrever destroy'],
                    ['setState()', 'para batch (3+ props)'],
                    ['JSON-safe', 'manter estado serializavel'],
                  ].map(([hl, text]) => (
                    <li key={hl} className="flex items-start gap-1.5">
                      <span className="text-emerald-400 mt-px">&#x2713;</span>
                      <span><Hl>{hl}</Hl> {text}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="bg-red-500/5 border border-red-500/20 rounded-xl p-6">
                <h4 className="text-red-300 font-semibold mb-3">NUNCA</h4>
                <ul className="space-y-1.5 text-xs text-gray-300">
                  {[
                    'Exportar defaultState separado da classe',
                    'Criar constructor so para chamar super()',
                    'Esquecer static componentName',
                    'Armazenar Functions/Dates no state',
                    'Usar nomes reservados (id, state, ws, $room)',
                    'Emitir eventos sem subscrever primeiro',
                  ].map((text) => (
                    <li key={text} className="flex items-start gap-1.5">
                      <span className="text-red-400 mt-px">&#x2717;</span>
                      <span>{text}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <h3 className="text-lg font-semibold text-white mb-4">setState vs Acesso Direto</h3>
            <div className="bg-white/5 border border-white/10 rounded-xl overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/10">
                    <th className="text-left px-4 py-2.5 text-gray-400 font-medium text-xs">Cenario</th>
                    <th className="text-left px-4 py-2.5 text-gray-400 font-medium text-xs">Metodo</th>
                    <th className="text-left px-4 py-2.5 text-gray-400 font-medium text-xs">Deltas</th>
                  </tr>
                </thead>
                <tbody className="text-gray-300 text-xs">
                  <tr className="border-b border-white/10">
                    <td className="px-4 py-2.5">1 propriedade</td>
                    <td className="px-4 py-2.5"><Hl>this.count++</Hl></td>
                    <td className="px-4 py-2.5">1</td>
                  </tr>
                  <tr className="border-b border-white/10">
                    <td className="px-4 py-2.5">2-3 propriedades</td>
                    <td className="px-4 py-2.5"><Hl>{'setState({...})'}</Hl></td>
                    <td className="px-4 py-2.5">1</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5">Estado anterior</td>
                    <td className="px-4 py-2.5"><Hl>{'setState(fn)'}</Hl></td>
                    <td className="px-4 py-2.5">1</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* ─── Footer ────────────────────────────────────────────── */}
          <footer className="mt-20 pt-10 border-t border-white/10 text-center pb-10">
            <p className="text-gray-500 text-sm">@fluxstack/live v{__FLUXSTACK_LIVE_VERSION__}</p>
            <p className="text-gray-600 text-xs mt-1">
              Veja demos interativas completas: Counter, Form, Chat, Room Chat, Auth, Upload.
            </p>
          </footer>

        </div>
      </main>
    </div>
  )
}

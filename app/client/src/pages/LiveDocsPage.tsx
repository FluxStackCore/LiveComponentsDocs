'use client'
import { useState, useEffect, useId, useRef, useCallback } from 'react'
import { Live } from '@/core/client'
import { DocsSidebar, useActiveSection, allSectionIds } from '../components/docs/DocsSidebar'
import { LiveCounter } from '@server/live/LiveCounter'
import { LiveLocalCounter } from '@server/live/LiveLocalCounter'
import { LiveForm } from '@server/live/LiveForm'
import { CursorsDemo } from '../live/CursorsDemo'
import { ClockDemo } from '../live/ClockDemo'
import { useLocale } from '../i18n'
import { getCharts } from '../i18n/translations/charts'

// ─── Mermaid Init ───────────────────────────────────────────────────────────────

// Baixada só quando há um diagrama na tela: são centenas de KB, e o servidor não precisa dela.
let loading: Promise<typeof import('mermaid').default> | undefined
const loadMermaid = () =>
  (loading ??= import('mermaid').then(({ default: mermaid }) => {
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
    return mermaid
  }))

function MermaidDiagram({ chart, className = '' }: { chart: string; className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [svg, setSvg] = useState('')
  const id = `mermaid-${useId().replace(/[^\w-]/g, '')}`

  const renderChart = useCallback(async () => {
    try {
      const mermaid = await loadMermaid()
      const { svg: renderedSvg } = await mermaid.render(id, chart)
      setSvg(renderedSvg)
    } catch {
      // fallback: show raw chart
      setSvg('')
    }
  }, [chart, id])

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
  const { t } = useLocale()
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
        {copied ? t('common.copied') : t('common.copy')}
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
  const { t } = useLocale()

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
                  ? colors?.active
                  : `bg-white/5 border-white/10 text-gray-400 hover:text-gray-200 hover:bg-white/10 ${colors?.inactive ?? ''}`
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
            title={t('codeTitle.installation')}
            language="bash"
            code={`bun add @fluxstack/live @fluxstack/live-elysia`}
          />

          <h3 className="text-sm font-semibold text-purple-300 mt-6 mb-2">{t('frameworkSetup.elysia.autoDiscovery')}</h3>
          <CodeBlock
            title={t('codeTitle.autoDiscovery')}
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
            {t('frameworkSetup.elysia.firstRunWarning')}
          </InfoBox>

          <InfoBox type="info">
            {t('frameworkSetup.elysia.whyBothInfo')}
          </InfoBox>

          <h3 className="text-sm font-semibold text-blue-300 mt-6 mb-2">{t('frameworkSetup.elysia.manualRegister')}</h3>
          <CodeBlock
            title={t('codeTitle.manualRegister')}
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
            {t('frameworkSetup.elysia.elysiaTransportTip')}
          </InfoBox>
        </div>
      )}

      {active === 'express' && (
        <div>
          <CodeBlock
            title={t('codeTitle.installation')}
            language="bash"
            code={`npm install @fluxstack/live @fluxstack/live-express express ws`}
          />

          <h3 className="text-sm font-semibold text-purple-300 mt-6 mb-2">{t('frameworkSetup.express.option1')}</h3>
          <CodeBlock
            title={t('codeTitle.middleware')}
            code={`import express from 'express'
import { live } from '@fluxstack/live-express'

const app = express()

// Uma linha — configura WS, rotas HTTP e client bundle
app.use(live({ componentsPath: './components' }))

app.listen(3000)`}
          />

          <h3 className="text-sm font-semibold text-blue-300 mt-6 mb-2">{t('frameworkSetup.express.option2')}</h3>
          <CodeBlock
            title={t('codeTitle.factory')}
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

          <h3 className="text-sm font-semibold text-emerald-300 mt-6 mb-2">{t('frameworkSetup.express.option3')}</h3>
          <CodeBlock
            title={t('codeTitle.manual')}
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
            {t('frameworkSetup.express.wsInfo')}
          </InfoBox>
        </div>
      )}

      {active === 'fastify' && (
        <div>
          <CodeBlock
            title={t('codeTitle.installation')}
            language="bash"
            code={`npm install @fluxstack/live @fluxstack/live-fastify fastify @fastify/websocket`}
          />

          <h3 className="text-sm font-semibold text-purple-300 mt-6 mb-2">{t('frameworkSetup.fastify.option1')}</h3>
          <CodeBlock
            title={t('codeTitle.plugin')}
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

          <h3 className="text-sm font-semibold text-blue-300 mt-6 mb-2">{t('frameworkSetup.fastify.option2')}</h3>
          <CodeBlock
            title={t('codeTitle.factory')}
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

          <h3 className="text-sm font-semibold text-emerald-300 mt-6 mb-2">{t('frameworkSetup.fastify.option3')}</h3>
          <CodeBlock
            title={t('codeTitle.manual')}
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
            {t('frameworkSetup.fastify.pluginTip')}
          </InfoBox>
        </div>
      )}

      {active === 'react' && (
        <div>
          <CodeBlock
            title={t('codeTitle.installation')}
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

          <h3 className="text-lg font-semibold text-white mt-8 mb-3">{t('frameworkSetup.react.liveUseOptions')}</h3>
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
            {t('frameworkSetup.react.liveUseInfo')}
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
  const { t } = useLocale()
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
            {v === 'demo' ? t('common.demo') : t('common.code')}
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
  const { t } = useLocale()
  return (
    <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-5 my-4">
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm font-semibold text-gray-300">{t('common.liveDemo')}</span>
        <span className={`px-2 py-0.5 rounded-full text-xs ${
          counter.$connected ? 'bg-emerald-500/20 text-emerald-300' : 'bg-red-500/20 text-red-300'
        }`}>{counter.$connected ? t('common.connected') : t('common.offline')}</span>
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
          className="px-3 h-10 text-xs bg-gray-500/20 hover:bg-gray-500/30 border border-gray-500/30 text-gray-300 rounded-lg transition-all disabled:opacity-50">{t('common.reset')}</button>
        <button onClick={() => counter.increment()} disabled={counter.$loading}
          className="w-10 h-10 flex items-center justify-center text-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/30 text-emerald-300 rounded-lg transition-all disabled:opacity-50">+</button>
      </div>
      <details>
        <summary className="text-gray-500 text-xs cursor-pointer">{t('common.serverState')}</summary>
        <pre className="mt-2 p-2 bg-black/40 rounded-lg text-xs text-green-400 overflow-auto">{JSON.stringify(counter.$state, null, 2)}</pre>
      </details>
    </div>
  )
}

function InteractiveSharedDemo() {
  const a = Live.use(LiveCounter, { room: 'docs-shared', persistState: false })
  const b = Live.use(LiveCounter, { room: 'docs-shared', persistState: false })
  const { t } = useLocale()
  return (
    <div className="grid grid-cols-2 gap-3 my-4">
      {[{ label: t('roomDemo.instanceA'), c: a }, { label: t('roomDemo.instanceB'), c: b }].map(({ label, c }) => (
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
  const { t } = useLocale()
  if (form.submitted) {
    return (
      <div className="bg-white/5 border border-white/10 rounded-xl p-5 my-4 text-center">
        <p className="text-white font-semibold mb-1">{t('common.submitted')}</p>
        <p className="text-gray-400 text-sm">Nome: <span className="text-emerald-300">{form.name}</span> | Email: <span className="text-emerald-300">{form.email}</span></p>
        <button onClick={() => form.reset()} className="mt-3 px-3 py-1.5 bg-purple-500/20 border border-purple-500/30 text-purple-200 rounded-lg text-xs hover:bg-purple-500/30 transition-all">{t('common.reset')}</button>
      </div>
    )
  }
  return (
    <div className="bg-white/5 border border-white/10 rounded-xl p-5 my-4">
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm font-semibold text-gray-300">{t('common.demo')}: $field()</span>
        <span className={`px-2 py-0.5 rounded-full text-xs ${form.$connected ? 'bg-emerald-500/20 text-emerald-300' : 'bg-red-500/20 text-red-300'}`}>
          {form.$connected ? t('common.connected') : t('common.offline')}
        </span>
      </div>
      <div className="space-y-2">
        <div>
          <label className="block text-gray-400 text-xs mb-1">{t('fieldBinding.nameLabel')} <span className="text-purple-400">{t('fieldBinding.nameSync')}</span></label>
          <input {...form.$field('name', { syncOn: 'blur' })} placeholder={t('fieldBinding.namePlaceholder')}
            className="w-full px-3 py-2 bg-white/5 border border-white/20 rounded-lg text-white placeholder-gray-500 focus:border-purple-500 focus:outline-none text-sm" />
        </div>
        <div>
          <label className="block text-gray-400 text-xs mb-1">{t('fieldBinding.emailLabel')} <span className="text-blue-400">{t('fieldBinding.emailSync')}</span></label>
          <input {...form.$field('email', { syncOn: 'change', debounce: 500 })} type="email" placeholder={t('fieldBinding.emailPlaceholder')}
            className="w-full px-3 py-2 bg-white/5 border border-white/20 rounded-lg text-white placeholder-gray-500 focus:border-purple-500 focus:outline-none text-sm" />
        </div>
        <div className="flex gap-2">
          <button onClick={async () => { try { await form.$sync(); await form.submit() } catch (e: any) { alert(e.message) } }} disabled={!form.$connected}
            className="flex-1 px-3 py-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg text-sm font-medium disabled:opacity-50 transition-all">
            {form.$loading ? t('common.sending') : t('common.send')}
          </button>
          <button onClick={() => form.reset()} className="px-3 py-2 bg-gray-600 text-white rounded-lg text-sm hover:bg-gray-500 transition-all">{t('common.clear')}</button>
        </div>
      </div>
      <details className="mt-3">
        <summary className="text-gray-500 text-xs cursor-pointer">{t('common.serverState')}</summary>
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

function useNavigation(): NavGroup[] {
  const { t } = useLocale()
  return [
    {
      title: t('nav.groups.introduction'),
      items: [
        { id: 'overview', label: t('nav.items.overview') },
        { id: 'architecture', label: t('nav.items.architecture') },
      ],
    },
    {
      title: t('nav.groups.packages'),
      items: [
        { id: 'packages', label: t('nav.items.packages') },
        { id: 'installation', label: t('nav.items.installation') },
      ],
    },
    {
      title: t('nav.groups.frameworkSetup'),
      items: [
        { id: 'framework-setup', label: t('nav.items.frameworkSetup') },
      ],
    },
    {
      title: t('nav.groups.gettingStarted'),
      items: [
        { id: 'server-component', label: t('nav.items.serverComponent') },
        { id: 'result', label: t('nav.items.result') },
      ],
    },
    {
      title: t('nav.groups.state'),
      items: [
        { id: 'direct-access', label: t('nav.items.directAccess') },
        { id: 'set-value', label: t('nav.items.setValue') },
      ],
    },
    {
      title: t('nav.groups.forms'),
      items: [
        { id: 'field-binding', label: t('nav.items.fieldBinding') },
      ],
    },
    {
      title: t('nav.groups.multiUser'),
      items: [
        { id: 'rooms', label: t('nav.items.rooms') },
        { id: 'room-emit', label: t('nav.items.roomEmit') },
        { id: 'room-listen', label: t('nav.items.roomListen') },
        { id: 'room-demo', label: t('nav.items.roomDemo') },
        { id: 'cursors-demo', label: t('nav.items.cursorsDemo') },
        { id: 'room-flow', label: t('nav.items.roomFlow') },
      ],
    },
    {
      title: t('nav.groups.advanced'),
      items: [
        { id: 'server-tasks', label: t('nav.items.serverTasks') },
        { id: 'lifecycle', label: t('nav.items.lifecycle') },
        { id: 'constructor', label: t('nav.items.constructor') },
        { id: 'state-signing', label: t('nav.items.stateSigning') },
      ],
    },
    {
      title: t('nav.groups.horizontalScaling'),
      items: [
        { id: 'cluster-overview', label: t('nav.items.clusterOverview') },
        { id: 'cluster-setup', label: t('nav.items.clusterSetup') },
        { id: 'cluster-keys', label: t('nav.items.clusterKeys') },
        { id: 'cluster-failover', label: t('nav.items.clusterFailover') },
        { id: 'cluster-custom', label: t('nav.items.clusterCustom') },
      ],
    },
    {
      title: t('nav.groups.reference'),
      items: [
        { id: 'client-api', label: t('nav.items.clientApi') },
        { id: 'server-api', label: t('nav.items.serverApi') },
        { id: 'rules', label: t('nav.items.rules') },
      ],
    },
  ]
}

// ─── Sidebar Component ──────────────────────────────────────────────────────────

function Sidebar({ activeId }: { activeId: string }) {
  const { t } = useLocale()
  const navigation = useNavigation()
  return (
    <aside className="w-64 shrink-0 hidden lg:block border-r border-white/10 bg-slate-900/80 backdrop-blur-md">
      <div className="sticky top-[72px] h-[calc(100vh-72px)] overflow-y-auto py-8 px-5 custom-scrollbar">
        <div className="mb-8">
          <h2 className="text-lg font-bold bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
            {t('hero.title')}
          </h2>
          <p className="text-xs text-gray-500 mt-1">{t('common.version')}</p>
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
  const { t } = useLocale()
  const navigation = useNavigation()
  return (
    <div className="lg:hidden mb-6">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-sm text-gray-300"
      >
        <span>{t('common.navigation')}</span>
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
  const [mobileOpen, setMobileOpen] = useState(false)
  const activeSection = useActiveSection(allSectionIds)
  const { t, translations, locale } = useLocale()
  const charts = getCharts(locale)

  const handleNavigate = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <div className="flex min-h-[calc(100vh-72px)]">
      {/* Sidebar */}
      <DocsSidebar
        activeSection={activeSection}
        onNavigate={handleNavigate}
        mobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
      />

      {/* Content */}
      <main className="flex-1 min-w-0 px-6 lg:px-10 py-8 lg:pl-[276px]">
        <div>

          {/* Mobile menu button */}
          <button
            onClick={() => setMobileOpen(true)}
            className="lg:hidden mb-6 w-full flex items-center justify-between px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-sm text-gray-300 hover:bg-white/[0.08] transition-colors"
          >
            <span>{t('common.navigation')}</span>
            <span>&#x2630;</span>
          </button>

          {/* ─── Hero ──────────────────────────────────────────────── */}
          <div className="mb-16">
            <h1 className="text-4xl lg:text-5xl font-bold mb-4 bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
              {t('hero.title')}
            </h1>
            <p className="text-lg text-gray-300 leading-relaxed">
              {t('hero.subtitle')}
            </p>
            <div className="flex flex-wrap gap-2 mt-5">
              {translations.hero.tags.map((f) => (
                <span key={f} className="px-2.5 py-1 bg-white/5 border border-white/10 text-gray-400 rounded-full text-xs">{f}</span>
              ))}
            </div>
          </div>

          {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
          {/* ─── GRUPO: Introducao ─────────────────────────────────── */}
          {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}

          {/* ─── Overview ──────────────────────────────────────────── */}
          <section id="overview" className="scroll-mt-24 mb-24">
            <h2 className="text-2xl font-bold text-white mb-5">{t('overview.title')}</h2>
            <p className="text-gray-300 leading-relaxed mb-6">
              {t('overview.description')}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
              {[
                { icon: '\u26A1', title: t('overview.cards.serverState.title'), desc: t('overview.cards.serverState.desc') },
                { icon: '\uD83D\uDD04', title: t('overview.cards.realTimeSync.title'), desc: t('overview.cards.realTimeSync.desc') },
                { icon: '\uD83D\uDC65', title: t('overview.cards.multiUserRooms.title'), desc: t('overview.cards.multiUserRooms.desc') },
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
          <section id="architecture" className="scroll-mt-24 mb-24">
            <h2 className="text-2xl font-bold text-white mb-5">{t('architecture.title')}</h2>
            <p className="text-gray-300 leading-relaxed mb-6">
              {t('architecture.description')}
            </p>

            <h3 className="text-sm font-semibold text-purple-300 mb-3">{t('architecture.overviewSimplified')}</h3>
            <MermaidDiagram className="mb-6" chart={charts.overview} />

            <h3 className="text-sm font-semibold text-blue-300 mb-3">{t('architecture.fullProtocol')}</h3>
            <MermaidDiagram className="mb-6" chart={charts.fullProtocol} />

            <h3 className="text-lg font-semibold text-white mb-3">{t('architecture.messageTypes')}</h3>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 mb-6">
              <div className="bg-white/5 border border-white/10 rounded-xl overflow-hidden">
                <div className="px-4 py-2 bg-purple-500/10 border-b border-white/10">
                  <span className="text-xs font-semibold text-purple-300">{t('architecture.clientToServer')}</span>
                </div>
                <div className="p-4">
                  <div className="space-y-1 text-xs font-mono text-gray-300">
                    {translations.architecture.clientMessages.map(([msg, desc]) => (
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
                  <span className="text-xs font-semibold text-blue-300">{t('architecture.serverToClient')}</span>
                </div>
                <div className="p-4">
                  <div className="space-y-1 text-xs font-mono text-gray-300">
                    {translations.architecture.serverMessages.map(([msg, desc]) => (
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
              {t('architecture.batcherInfo')}
            </InfoBox>
          </section>

          {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
          {/* ─── GRUPO: Packages ──────────────────────────────────── */}
          {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
          <hr className="border-white/[0.06] my-20" />

          {/* ─── Package Architecture ────────────────────────────── */}
          <section id="packages" className="scroll-mt-24 mb-24">
            <h2 className="text-2xl font-bold text-white mb-5">{t('packages.title')}</h2>
            <p className="text-gray-300 leading-relaxed mb-6">
              {t('packages.description')}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
              {translations.packages.items.map((item) => (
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
              title={t('codeTitle.importsServerVsClient')}
              code={`// ─── Server (app/server/live/) ───────────────────
import { LiveComponent } from '@fluxstack/live'

// ─── Client (app/client/src/) ────────────────────
import { Live } from '@fluxstack/live-react'

// ─── Adapter (configuracao do server) ────────────
import { elysiaLive } from '@fluxstack/live-elysia'`}
            />

            <InfoBox type="info">
              {t('packages.publicActionsInfo')}
            </InfoBox>
          </section>

          {/* ─── Installation ────────────────────────────────────── */}
          <section id="installation" className="scroll-mt-24 mb-24">
            <h2 className="text-2xl font-bold text-white mb-5">{t('installation.title')}</h2>
            <CodeBlock
              title={t('codeTitle.terminal')}
              language="bash"
              code={`# Instalar packages necessarios
bun add @fluxstack/live @fluxstack/live-elysia @fluxstack/live-react @fluxstack/live-client`}
            />
            <InfoBox type="tip">
              {t('installation.tip')}
            </InfoBox>
          </section>

          {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
          {/* ─── GRUPO: Framework Setup ──────────────────────────── */}
          {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
          <hr className="border-white/[0.06] my-20" />

          {/* ─── Framework Setup (Tabs) ──────────────────────────── */}
          <section id="framework-setup" className="scroll-mt-24 mb-24">
            <h2 className="text-2xl font-bold text-white mb-2">{t('frameworkSetup.title')}</h2>
            <p className="text-gray-400 text-sm mb-6">
              {t('frameworkSetup.description')}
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
          <hr className="border-white/[0.06] my-20" />

          {/* ─── Server + Client Component (side by side) ────────── */}
          <section id="server-component" className="scroll-mt-24 mb-24">
            <h2 className="text-2xl font-bold text-white mb-5">{t('serverComponent.title')}</h2>
            <p className="text-gray-300 leading-relaxed mb-6">
              {t('serverComponent.description')}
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
              {t('serverComponent.reactiveProxyTip')}
            </InfoBox>
          </section>

          {/* ─── Result Demo ───────────────────────────────────────── */}
          <section id="result" className="scroll-mt-24 mb-24">
            <h2 className="text-2xl font-bold text-white mb-5">{t('result.title')}</h2>
            <p className="text-gray-300 leading-relaxed mb-3">
              {t('result.description')}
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
                    {t('result.demoExplanation')}
                  </p>
                </div>
              }
            />
          </section>

          {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
          {/* ─── GRUPO: Estado ─────────────────────────────────────── */}
          {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
          <hr className="border-white/[0.06] my-20" />

          {/* ─── Direct Access + setState (side by side) ────────────── */}
          <section id="direct-access" className="scroll-mt-24 mb-24">
            <h2 className="text-2xl font-bold text-white mb-5">{t('directAccess.title')}</h2>
            <p className="text-gray-300 leading-relaxed mb-6">
              {t('directAccess.description')}
            </p>

            <div id="set-state" className="scroll-mt-24 grid grid-cols-1 lg:grid-cols-2 gap-3 items-start">
              <div>
                <h3 className="text-sm font-semibold text-purple-300 mb-2">{t('directAccess.directTitle')}</h3>
                <CodeBlock className="" code={`// Declara a propriedade para TypeScript
declare count: number
declare message: string

// Acesso direto - auto-sync via Proxy
this.count++           // 1 STATE_DELTA emitido
this.message = 'Ola'   // 1 STATE_DELTA emitido`} />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-blue-300 mb-2">{t('directAccess.batchTitle')}</h3>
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
              {t('directAccess.performanceWarning')}
            </InfoBox>
          </section>

          {/* ─── setValue ──────────────────────────────────────────── */}
          <section id="set-value" className="scroll-mt-24 mb-24">
            <h2 className="text-2xl font-bold text-white mb-5">{t('setValue.title')}</h2>
            <p className="text-gray-300 leading-relaxed mb-3">
              {t('setValue.description')}
            </p>
            <CodeBlock code={`// O cliente pode setar qualquer chave do estado
await component.setValue({ key: 'count', value: 42 })`} />
          </section>

          {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
          {/* ─── GRUPO: Formularios ────────────────────────────────── */}
          {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
          <hr className="border-white/[0.06] my-20" />

          {/* ─── Field Binding ─────────────────────────────────────── */}
          <section id="field-binding" className="scroll-mt-24 mb-24">
            <h2 className="text-2xl font-bold text-white mb-5">{t('fieldBinding.title')}</h2>
            <p className="text-gray-300 leading-relaxed mb-3">
              {t('fieldBinding.description')}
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
                    {t('fieldBinding.demoHint')}
                  </p>
                  <InteractiveFormDemo />
                </div>
              }
            />
          </section>

          {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
          {/* ─── GRUPO: Multi-User ─────────────────────────────────── */}
          {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
          <hr className="border-white/[0.06] my-20" />

          {/* ─── Rooms ─────────────────────────────────────────────── */}
          <section id="rooms" className="scroll-mt-24 mb-24">
            <h2 className="text-2xl font-bold text-white mb-5">{t('rooms.title')}</h2>
            <p className="text-gray-300 leading-relaxed mb-6">
              {t('rooms.description')}
            </p>

            <MermaidDiagram className="mb-6" chart={charts.roomSystem} />

            <CodeBlock
              title={t('codeTitle.clientConnectRoom')}
              code={`const chat = Live.use(LiveChat, {
  room: 'sala-geral'  // Todos na mesma sala sincronizam
})

await chat.sendMessage({ text: 'Ola!' })`}
            />
          </section>

          {/* ─── Room Emit ─────────────────────────────────────────── */}
          <section id="room-emit" className="scroll-mt-24 mb-24">
            <h2 className="text-2xl font-bold text-white mb-5">{t('roomEmit.title')}</h2>
            <CodeBlock
              title={t('codeTitle.serverEmitEvents')}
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
          <section id="room-listen" className="scroll-mt-24 mb-24">
            <h2 className="text-2xl font-bold text-white mb-5">{t('roomListen.title')}</h2>
            <CodeBlock
              title={t('codeTitle.serverListenEvents')}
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
          <section id="room-demo" className="scroll-mt-24 mb-24">
            <h2 className="text-2xl font-bold text-white mb-5">{t('roomDemo.title')}</h2>
            <p className="text-gray-300 leading-relaxed mb-3">
              {t('roomDemo.description')}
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
                    {t('roomDemo.openTabHint')}
                  </p>
                </div>
              }
            />
          </section>

          {/* ─── Cursors Demo ──────────────────────────────────────── */}
          <section id="cursors-demo" className="scroll-mt-24 mb-24">
            <h2 className="text-2xl font-bold text-white mb-5">{t('cursorsDemo.title')}</h2>
            <p className="text-gray-300 leading-relaxed mb-3">
              {t('cursorsDemo.description')} <strong className="text-white">{t('cursorsDemo.openTabHint')}</strong>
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
          <section id="room-flow" className="scroll-mt-24 mb-24">
            <h2 className="text-2xl font-bold text-white mb-5">{t('roomFlow.title')}</h2>
            <MermaidDiagram chart={charts.roomFlow} />
          </section>

          {/* ─── Typed Rooms (LiveRoom) ─────────────────────────── */}
          <section id="typed-rooms" className="scroll-mt-24 mb-24">
            <h2 className="text-2xl font-bold text-white mb-5">{t('typedRooms.title')}</h2>
            <p className="text-gray-300 leading-relaxed mb-6">
              {t('typedRooms.description')}
            </p>

            <CodeBlock
              title={t('codeTitle.defineTypedRoom')}
              code={`import { LiveRoom } from '@fluxstack/live'

interface ChatMessage { from: string; text: string; ts: number }

export class ChatRoom extends LiveRoom<
  { messages: ChatMessage[]; userCount: number },        // TState
  { 'message:new': ChatMessage; 'user:joined': string }, // TEvents
  { topic: string }                                       // TMeta (server-only)
> {
  static roomName = 'chat'       // rooms created as "chat:{id}"
  static defaultState = { messages: [], userCount: 0 }

  onJoin(componentId: string, context?: { userId?: string }) {
    this.setState({ userCount: this.state.userCount + 1 })
    this.emit('user:joined', context?.userId ?? 'Anonymous')
  }

  onLeave(componentId: string) {
    this.setState({ userCount: this.state.userCount - 1 })
  }

  sendMessage(from: string, text: string) {
    const msg = { from, text, ts: Date.now() }
    this.emit('message:new', msg)  // binary msgpack to all members
    return msg
  }
}`}
            />

            <CodeBlock
              className="mt-4"
              title={t('codeTitle.useTypedRoom')}
              code={`export class LiveChat extends LiveComponent<{ messages: ChatMessage[] }> {
  static componentName = 'LiveChat'
  static defaultState = { messages: [] }
  static publicActions = ['send'] as const

  constructor(initialState: any, ws: any, options: any) {
    super(initialState, ws, options)
    const room = this.$room(ChatRoom, 'general')  // fully typed!
    room.join()
    room.on('message:new', (msg) => {              // msg is typed
      this.setState({ messages: [...this.state.messages, msg] })
    })
  }

  send(payload: { text: string }) {
    const room = this.$room(ChatRoom, 'general')
    room.emit('message:new', { from: 'user', text: payload.text, ts: Date.now() })
  }
}`}
            />

            <CodeBlock
              className="mt-4"
              title={t('codeTitle.registerRooms')}
              code={`const server = new LiveServer({
  transport: new ElysiaTransport(app),
  rooms: [ChatRoom, CounterRoom],  // register typed rooms
  componentsPath: './server/live',
})`}
            />

            <InfoBox type="info">
              {t('typedRooms.lifecycleInfo')}
            </InfoBox>

            <h3 className="text-lg font-semibold text-white mt-8 mb-3">{t('typedRooms.binaryProtocol')}</h3>
            <p className="text-gray-300 leading-relaxed mb-4">
              {t('typedRooms.binaryProtocolDesc')}
            </p>
            <CodeBlock
              title={t('codeTitle.wireFormat')}
              language="text"
              code={`[frameType:u8][compIdLen:u8][compId:utf8][roomIdLen:u8][roomId:utf8][eventLen:u16BE][event:utf8][payload:msgpack]

Frame 0x02: Room event broadcast
Frame 0x03: Room state update (deep diff — only changed fields)`}
            />

            <h3 className="text-lg font-semibold text-white mt-8 mb-3">{t('typedRooms.customCodec')}</h3>
            <CodeBlock
              title={t('codeTitle.jsonInsteadMsgpack')}
              code={`export class MyRoom extends LiveRoom<...> {
  static prefix = 'my'
  static $options = { codec: 'json' }        // JSON over binary frames
  // or: static $options = { codec: myCustomCodec }  // { encode, decode }
}`}
            />
          </section>

          {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
          {/* ─── GRUPO: Avancado ───────────────────────────────────── */}
          {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
          <hr className="border-white/[0.06] my-20" />

          {/* ─── Server Tasks (Clock) ────────────────────────────────── */}
          <section id="server-tasks" className="scroll-mt-24 mb-24">
            <h2 className="text-2xl font-bold text-white mb-5">{t('serverTasks.title')}</h2>
            <p className="text-gray-300 leading-relaxed mb-3">
              {t('serverTasks.description')}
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
              {t('serverTasks.cleanupWarning')}
            </InfoBox>
          </section>

          {/* ─── Lifecycle ─────────────────────────────────────────── */}
          <section id="lifecycle" className="scroll-mt-24 mb-24">
            <h2 className="text-2xl font-bold text-white mb-5">{t('lifecycle.title')}</h2>

            <MermaidDiagram className="mb-6" chart={charts.lifecycle} />

            <div className="space-y-4 mb-4">
              {translations.lifecycle.steps.map(({ n, t: stepTitle, d }) => (
                <div key={n} className="flex gap-4 items-start">
                  <div className="w-8 h-8 rounded-full bg-purple-500/20 border border-purple-500/30 flex items-center justify-center text-purple-300 text-sm font-bold shrink-0">{n}</div>
                  <div>
                    <h4 className="text-white font-semibold text-sm mb-0.5">{stepTitle}</h4>
                    <p className="text-gray-400 text-sm leading-relaxed">{d}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* ─── Constructor ───────────────────────────────────────── */}
          <section id="constructor" className="scroll-mt-24 mb-24">
            <h2 className="text-2xl font-bold text-white mb-5">{t('constructor.title')}</h2>
            <CodeBlock
              title={t('codeTitle.completeExample')}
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
              {t('constructor.tip')}
            </InfoBox>
          </section>

          {/* ─── State Signing ─────────────────────────────────────── */}
          <section id="state-signing" className="scroll-mt-24 mb-24">
            <h2 className="text-2xl font-bold text-white mb-5">{t('stateSigning.title')}</h2>
            <p className="text-gray-300 leading-relaxed mb-6">
              {t('stateSigning.description')}
            </p>

            <MermaidDiagram className="mb-6" chart={charts.stateSigning} />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
              {[
                { icon: '\uD83D\uDD10', title: t('stateSigning.cards.hmac.title'), desc: t('stateSigning.cards.hmac.desc') },
                { icon: '\uD83D\uDD04', title: t('stateSigning.cards.keyRotation.title'), desc: t('stateSigning.cards.keyRotation.desc') },
                { icon: '\u23F1\uFE0F', title: t('stateSigning.cards.expiration.title'), desc: t('stateSigning.cards.expiration.desc') },
              ].map((card) => (
                <div key={card.title} className="bg-white/5 border border-white/10 rounded-xl p-5">
                  <div className="text-2xl mb-2">{card.icon}</div>
                  <h4 className="text-white font-semibold text-sm mb-1">{card.title}</h4>
                  <p className="text-gray-400 text-sm leading-relaxed">{card.desc}</p>
                </div>
              ))}
            </div>

            <h3 className="text-lg font-semibold text-white mb-3">{t('stateSigning.localStorageTitle')}</h3>
            <CodeBlock
              title={t('codeTitle.signedStateStructure')}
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

            <h3 className="text-lg font-semibold text-white mt-8 mb-3">{t('stateSigning.validationFlowTitle')}</h3>
            <div className="space-y-3 mb-6">
              {translations.stateSigning.validationSteps.map(({ n, t: stepTitle, d }) => (
                <div key={n} className="flex gap-4 items-start">
                  <div className="w-8 h-8 rounded-full bg-purple-500/20 border border-purple-500/30 flex items-center justify-center text-purple-300 text-sm font-bold shrink-0">{n}</div>
                  <div>
                    <h4 className="text-white font-semibold text-sm mb-0.5">{stepTitle}</h4>
                    <p className="text-gray-400 text-sm leading-relaxed">{d}</p>
                  </div>
                </div>
              ))}
            </div>

            <h3 className="text-lg font-semibold text-white mb-3">{t('stateSigning.persistStateTitle')}</h3>
            <CodeBlock
              code={`// Habilitado por padrao — estado persiste e re-hidrata
const counter = Live.use(LiveCounter)

// Desabilitado — estado sempre comeca do zero
const clock = Live.use(LiveClock, { persistState: false })`}
            />

            <InfoBox type="tip">
              {t('stateSigning.persistStateTip')}
            </InfoBox>
          </section>

          {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
          {/* ─── GRUPO: Horizontal Scaling ──────────────────────────── */}
          {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
          <hr className="border-white/[0.06] my-20" />

          {/* ─── Cluster Overview ──────────────────────────────────── */}
          <section id="cluster-overview" className="scroll-mt-24 mb-24">
            <h2 className="text-2xl font-bold text-white mb-5">{t('clusterOverview.title')}</h2>
            <p className="text-gray-300 leading-relaxed mb-6">
              {t('clusterOverview.description')}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
              {[
                { icon: '\uD83D\uDD12', title: t('clusterOverview.cards.singletonOwnership.title'), desc: t('clusterOverview.cards.singletonOwnership.desc') },
                { icon: '\uD83D\uDD00', title: t('clusterOverview.cards.actionForwarding.title'), desc: t('clusterOverview.cards.actionForwarding.desc') },
                { icon: '\uD83D\uDEE1\uFE0F', title: t('clusterOverview.cards.failover.title'), desc: t('clusterOverview.cards.failover.desc') },
              ].map((card) => (
                <div key={card.title} className="bg-white/5 border border-white/10 rounded-xl p-5">
                  <div className="text-2xl mb-2">{card.icon}</div>
                  <h4 className="text-white font-semibold text-sm mb-1">{card.title}</h4>
                  <p className="text-gray-400 text-sm leading-relaxed">{card.desc}</p>
                </div>
              ))}
            </div>

            <h3 className="text-sm font-semibold text-purple-300 mb-3">{t('clusterOverview.multiServerArch')}</h3>
            <MermaidDiagram className="mb-6" chart={charts.clusterMultiServer} />

            <h3 className="text-sm font-semibold text-blue-300 mb-3">{t('clusterOverview.communicationFlow')}</h3>
            <MermaidDiagram className="mb-6" chart={charts.clusterCommunication} />

            <InfoBox type="info">
              {t('clusterOverview.zeroChangesInfo')}
            </InfoBox>
          </section>

          {/* ─── Cluster Setup ─────────────────────────────────────── */}
          <section id="cluster-setup" className="scroll-mt-24 mb-24">
            <h2 className="text-2xl font-bold text-white mb-5">{t('clusterSetup.title')}</h2>
            <p className="text-gray-300 leading-relaxed mb-6">
              {t('clusterSetup.description')}
            </p>

            <CodeBlock
              title={t('codeTitle.installation')}
              language="bash"
              code={`bun add @fluxstack/live-redis ioredis`}
            />

            <h3 className="text-sm font-semibold text-purple-300 mt-6 mb-2">{t('clusterSetup.clusterOnly')}</h3>
            <CodeBlock
              title={t('codeTitle.clusterAdapter')}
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

            <h3 className="text-sm font-semibold text-blue-300 mt-6 mb-2">{t('clusterSetup.clusterAndRooms')}</h3>
            <CodeBlock
              title={t('codeTitle.fullSetup')}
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
              {t('clusterSetup.subscriberTip')}
            </InfoBox>
          </section>

          {/* ─── Cluster Keys & Config ─────────────────────────────── */}
          <section id="cluster-keys" className="scroll-mt-24 mb-24">
            <h2 className="text-2xl font-bold text-white mb-5">{t('clusterKeys.title')}</h2>

            <h3 className="text-lg font-semibold text-white mb-3">{t('clusterKeys.redisKeysTitle')}</h3>
            <div className="bg-white/5 border border-white/10 rounded-xl overflow-hidden mb-6">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/10">
                    <th className="text-left px-4 py-3 text-gray-400 font-medium text-xs">{t('clusterKeys.tableHeaders.keyPattern')}</th>
                    <th className="text-left px-4 py-3 text-gray-400 font-medium text-xs">{t('clusterKeys.tableHeaders.ttl')}</th>
                    <th className="text-left px-4 py-3 text-gray-400 font-medium text-xs">{t('clusterKeys.tableHeaders.description')}</th>
                  </tr>
                </thead>
                <tbody className="text-gray-300 text-xs">
                  {translations.clusterKeys.keys.map(([key, ttl, desc]) => (
                    <tr key={key} className="border-b border-white/10 last:border-0">
                      <td className="px-4 py-2.5 font-mono text-purple-300">{`fluxstack:cluster:${key}`}</td>
                      <td className="px-4 py-2.5 text-amber-300">{ttl}</td>
                      <td className="px-4 py-2.5">{desc}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <h3 className="text-lg font-semibold text-white mb-3">{t('clusterKeys.configTitle')}</h3>
            <CodeBlock
              title={t('codeTitle.redisClusterAdapterOptions')}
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
              {t('clusterKeys.ttlWarning')}
            </InfoBox>
          </section>

          {/* ─── Cluster Failover ──────────────────────────────────── */}
          <section id="cluster-failover" className="scroll-mt-24 mb-24">
            <h2 className="text-2xl font-bold text-white mb-5">{t('clusterFailover.title')}</h2>
            <p className="text-gray-300 leading-relaxed mb-6">
              {t('clusterFailover.description')}
            </p>

            <h3 className="text-sm font-semibold text-purple-300 mb-3">{t('clusterFailover.ownerCrashedScenario')}</h3>
            <MermaidDiagram className="mb-6" chart={charts.clusterFailover} />

            <h3 className="text-lg font-semibold text-white mt-8 mb-3">{t('clusterFailover.protectionLayersTitle')}</h3>
            <div className="space-y-4 mb-6">
              {translations.clusterFailover.protectionLayers.map(({ n, t: layerTitle, d }) => (
                <div key={n} className="flex gap-4 items-start">
                  <div className="w-8 h-8 rounded-full bg-purple-500/20 border border-purple-500/30 flex items-center justify-center text-purple-300 text-sm font-bold shrink-0">{n}</div>
                  <div>
                    <h4 className="text-white font-semibold text-sm mb-0.5">{layerTitle}</h4>
                    <p className="text-gray-400 text-sm leading-relaxed">{d}</p>
                  </div>
                </div>
              ))}
            </div>

            <h3 className="text-sm font-semibold text-blue-300 mb-3">{t('clusterFailover.heartbeatFlowTitle')}</h3>
            <MermaidDiagram className="mb-6" chart={charts.clusterHeartbeat} />

            <InfoBox type="info">
              {t('clusterFailover.mirroredStateInfo')}
            </InfoBox>
          </section>

          {/* ─── Custom Adapter ────────────────────────────────────── */}
          <section id="cluster-custom" className="scroll-mt-24 mb-24">
            <h2 className="text-2xl font-bold text-white mb-5">{t('clusterCustom.title')}</h2>
            <p className="text-gray-300 leading-relaxed mb-6">
              {t('clusterCustom.description')}
            </p>

            <CodeBlock
              title={t('codeTitle.customAdapter')}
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
              title={t('codeTitle.usingCustomAdapter')}
              code={`const server = new LiveServer({
  transport: new ElysiaTransport(app),
  componentsPath: join(import.meta.dir, 'components'),
  components: liveComponentClasses,
  cluster: new NatsClusterAdapter(),
})`}
            />

            <InfoBox type="tip">
              {t('clusterCustom.typesTip')}
            </InfoBox>
          </section>

          {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
          {/* ─── GRUPO: Referencia ─────────────────────────────────── */}
          {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
          <hr className="border-white/[0.06] my-20" />

          {/* ─── Client API ────────────────────────────────────────── */}
          <section id="client-api" className="scroll-mt-24 mb-24">
            <h2 className="text-2xl font-bold text-white mb-5">{t('clientApi.title')}</h2>
            <div className="bg-white/5 border border-white/10 rounded-xl overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/10">
                    <th className="text-left px-4 py-3 text-gray-400 font-medium">{t('common.property')}</th>
                    <th className="text-left px-4 py-3 text-gray-400 font-medium">{t('common.description')}</th>
                  </tr>
                </thead>
                <tbody className="text-gray-300">
                  {translations.clientApi.properties.map(([p, d]) => (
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
          <section id="server-api" className="scroll-mt-24 mb-24">
            <h2 className="text-2xl font-bold text-white mb-5">{t('serverApi.title')}</h2>
            <div className="bg-white/5 border border-white/10 rounded-xl overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/10">
                    <th className="text-left px-4 py-3 text-gray-400 font-medium">{t('common.property')}</th>
                    <th className="text-left px-4 py-3 text-gray-400 font-medium">{t('common.description')}</th>
                  </tr>
                </thead>
                <tbody className="text-gray-300">
                  {translations.serverApi.properties.map(([p, d]) => (
                    <tr key={p} className="border-b border-white/10 last:border-0">
                      <td className="px-4 py-2.5 font-mono text-purple-300 text-xs">{p}</td>
                      <td className="px-4 py-2.5 text-xs">{d}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <h3 className="text-lg font-semibold text-white mt-8 mb-3">{t('serverApi.liveServerOptionsTitle')}</h3>
            <div className="bg-white/5 border border-white/10 rounded-xl overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/10">
                    <th className="text-left px-4 py-3 text-gray-400 font-medium">{t('common.option')}</th>
                    <th className="text-left px-4 py-3 text-gray-400 font-medium">{t('common.description')}</th>
                  </tr>
                </thead>
                <tbody className="text-gray-300">
                  {translations.serverApi.liveServerOptions.map(([p, d]) => (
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
          <section id="rules" className="scroll-mt-24 mb-24">
            <h2 className="text-2xl font-bold text-white mb-5">{t('rules.title')}</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-8">
              <div className="bg-emerald-500/5 border border-emerald-500/20 rounded-xl p-6">
                <h4 className="text-emerald-300 font-semibold mb-3">{t('rules.always')}</h4>
                <ul className="space-y-1.5 text-xs text-gray-300">
                  {translations.rules.alwaysRules.map(([hl, text]) => (
                    <li key={hl} className="flex items-start gap-1.5">
                      <span className="text-emerald-400 mt-px">&#x2713;</span>
                      <span><Hl>{hl}</Hl> {text}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="bg-red-500/5 border border-red-500/20 rounded-xl p-6">
                <h4 className="text-red-300 font-semibold mb-3">{t('rules.never')}</h4>
                <ul className="space-y-1.5 text-xs text-gray-300">
                  {translations.rules.neverRules.map((text) => (
                    <li key={text} className="flex items-start gap-1.5">
                      <span className="text-red-400 mt-px">&#x2717;</span>
                      <span>{text}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <h3 className="text-lg font-semibold text-white mb-4">{t('rules.setStateVsDirectTitle')}</h3>
            <div className="bg-white/5 border border-white/10 rounded-xl overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/10">
                    <th className="text-left px-4 py-2.5 text-gray-400 font-medium text-xs">{t('rules.comparisonHeaders.scenario')}</th>
                    <th className="text-left px-4 py-2.5 text-gray-400 font-medium text-xs">{t('rules.comparisonHeaders.method')}</th>
                    <th className="text-left px-4 py-2.5 text-gray-400 font-medium text-xs">{t('rules.comparisonHeaders.deltas')}</th>
                  </tr>
                </thead>
                <tbody className="text-gray-300 text-xs">
                  {translations.rules.comparison.map((row, i) => (
                    <tr key={i} className={i < translations.rules.comparison.length - 1 ? 'border-b border-white/10' : ''}>
                      <td className="px-4 py-2.5">{row.scenario}</td>
                      <td className="px-4 py-2.5"><Hl>{row.method}</Hl></td>
                      <td className="px-4 py-2.5">{row.deltas}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* ─── Footer ────────────────────────────────────────────── */}
          <footer className="mt-20 pt-10 border-t border-white/10 text-center pb-10">
            <p className="text-gray-500 text-sm">{t('footer.version')}</p>
            <p className="text-gray-600 text-xs mt-1">
              {t('footer.demos')}
            </p>
          </footer>

        </div>
      </main>
    </div>
  )
}

'use client'
import { useLiveComponents } from '@/core/client'
import { RscLink } from '../framework/RscLink'
import { useApiStatus } from '../hooks/useApiStatus'
import FluxStack from '@client/src/assets/fluxstack.svg'

const demos = [
  { to: '/counter', icon: '#', title: 'Counter', desc: 'Reactive state + room events', tag: 'state' },
  { to: '/form', icon: '>', title: 'Form', desc: '$field() binding + validation', tag: 'binding' },
  { to: '/chat', icon: '@', title: 'Chat', desc: 'Real-time messaging', tag: 'realtime' },
  { to: '/clock', icon: '~', title: 'Clock', desc: 'Server-side tick + timezone', tag: 'lifecycle' },
  { to: '/cursors', icon: '^', title: 'Cursors', desc: 'Multi-user mouse tracking', tag: 'rooms' },
  { to: '/upload', icon: '!', title: 'Upload', desc: 'Chunked binary upload', tag: 'binary' },
  { to: '/shared-counter', icon: '&', title: 'Shared Counter', desc: 'Typed LiveRoom + events', tag: 'rooms' },
  { to: '/room-chat', icon: '$', title: 'Room Chat', desc: 'Multi-room with directory', tag: 'rooms' },
  { to: '/auth', icon: '%', title: 'Auth', desc: 'Roles, permissions, guards', tag: 'security' },
  { to: '/ping-pong', icon: '*', title: 'Ping Pong', desc: 'Binary msgpack latency', tag: 'binary' },
]

const tagColors: Record<string, string> = {
  state: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20',
  binding: 'text-sky-400 bg-sky-400/10 border-sky-400/20',
  realtime: 'text-violet-400 bg-violet-400/10 border-violet-400/20',
  lifecycle: 'text-amber-400 bg-amber-400/10 border-amber-400/20',
  rooms: 'text-pink-400 bg-pink-400/10 border-pink-400/20',
  binary: 'text-orange-400 bg-orange-400/10 border-orange-400/20',
  security: 'text-red-400 bg-red-400/10 border-red-400/20',
}

export function HomePage() {
  const apiStatus = useApiStatus()
  const { connected } = useLiveComponents()

  return (
    <div className="min-h-[calc(100vh-72px)] px-4 sm:px-6 py-8 sm:py-12">
      <div className="max-w-6xl mx-auto">

        {/* Hero */}
        <div className="relative mb-12 sm:mb-16">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[500px] h-[300px] bg-theme-accent rounded-full blur-[150px] opacity-30 pointer-events-none" />

          <div className="relative text-center">
            <div className="inline-flex items-center gap-3 mb-6">
              <img src={FluxStack} alt="" className="w-10 h-10 sm:w-12 sm:h-12 drop-shadow-[0_0_20px_rgba(168,85,247,0.4)]" />
              <h1 className="text-3xl sm:text-4xl md:text-5xl font-black bg-theme-gradient bg-clip-text text-transparent tracking-tight">
                FluxStack Live
              </h1>
            </div>

            <p className="text-gray-400 text-sm sm:text-base max-w-xl mx-auto mb-6">
              Server-side components with reactive state synced to the browser in real time.
              Write logic once on the server — clients update in real-time.
            </p>

            {/* Terminal snippet */}
            <div className="max-w-lg mx-auto mb-8">
              <div className="bg-[#0c0c1a] border border-white/[0.08] rounded-xl overflow-hidden font-mono text-[13px] text-left">
                <div className="flex items-center gap-1.5 px-4 py-2.5 bg-white/[0.03] border-b border-white/[0.06]">
                  <div className="w-2.5 h-2.5 rounded-full bg-red-500/60" />
                  <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/60" />
                  <div className="w-2.5 h-2.5 rounded-full bg-green-500/60" />
                  <span className="ml-2 text-[11px] text-gray-600">server.ts</span>
                </div>
                <div className="p-4 leading-relaxed">
                  <span className="text-violet-400">export class</span>{' '}
                  <span className="text-emerald-400">Counter</span>{' '}
                  <span className="text-violet-400">extends</span>{' '}
                  <span className="text-sky-400">LiveComponent</span>
                  <span className="text-gray-500">{' {'}</span>
                  <br />
                  <span className="text-gray-600 ml-4">// state syncs to all clients automatically</span>
                  <br />
                  <span className="ml-4 text-amber-400">increment</span>
                  <span className="text-gray-500">() {'{'}</span>
                  <br />
                  <span className="ml-8 text-violet-400">this</span>
                  <span className="text-gray-500">.state.</span>
                  <span className="text-white">count</span>
                  <span className="text-sky-400">++</span>
                  <br />
                  <span className="ml-4 text-gray-500">{'}'}</span>
                  <br />
                  <span className="text-gray-500">{'}'}</span>
                </div>
              </div>
            </div>

            {/* Status indicators */}
            <div className="flex items-center justify-center gap-4 text-xs">
              <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border ${
                apiStatus === 'online'
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                  : apiStatus === 'offline'
                  ? 'bg-red-500/10 text-red-400 border-red-500/20'
                  : 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20'
              }`}>
                <div className={`w-1.5 h-1.5 rounded-full animate-pulse ${
                  apiStatus === 'online' ? 'bg-emerald-400' : apiStatus === 'offline' ? 'bg-red-400' : 'bg-yellow-400'
                }`} />
                {apiStatus === 'checking' ? 'API...' : apiStatus === 'online' ? 'API Online' : 'API Offline'}
              </div>
              <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border ${
                connected
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                  : 'bg-gray-500/10 text-gray-400 border-gray-500/20'
              }`}>
                <div className={`w-1.5 h-1.5 rounded-full ${connected ? 'bg-emerald-400 animate-pulse' : 'bg-gray-500'}`} />
                {connected ? 'Live connected' : 'Live disconnected'}
              </div>
              <span className="text-gray-600 font-mono">v0.12.2</span>
            </div>
          </div>
        </div>

        {/* Demo grid */}
        <div className="mb-8">
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-widest mb-4 flex items-center gap-2">
            <span className="w-8 h-px bg-gray-700" />
            Interactive Demos
            <span className="flex-1 h-px bg-gray-800" />
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3">
            {demos.map((demo) => (
              <RscLink
                key={demo.to}
                href={demo.to}
                className="group relative bg-white/[0.02] border border-white/[0.06] rounded-xl p-4 hover:bg-white/[0.05] hover:border-white/[0.12] transition-all duration-200 overflow-hidden"
              >
                {/* Glow on hover */}
                <div className="absolute inset-0 bg-gradient-to-br from-theme-accent/0 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />

                <div className="relative">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-mono text-lg text-theme opacity-60 group-hover:opacity-100 transition-opacity">{demo.icon}</span>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded border font-medium ${tagColors[demo.tag]}`}>
                      {demo.tag}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-white mb-1 group-hover:text-theme transition-colors">{demo.title}</h3>
                  <p className="text-[11px] text-gray-500 leading-relaxed">{demo.desc}</p>
                </div>
              </RscLink>
            ))}
          </div>
        </div>

        {/* Stack info */}
        <div className="text-center">
          <div className="inline-flex items-center gap-3 text-[11px] text-gray-600 font-mono">
            <span>bun</span>
            <span className="text-gray-800">|</span>
            <span>elysia</span>
            <span className="text-gray-800">|</span>
            <span>react 19</span>
            <span className="text-gray-800">|</span>
            <span>sse / websocket</span>
            <span className="text-gray-800">|</span>
            <span>typescript</span>
          </div>
        </div>

      </div>
    </div>
  )
}

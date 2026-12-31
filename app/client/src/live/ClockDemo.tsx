'use client'
import { Live } from '@/core/client'
import { LiveClock } from '@server/live/LiveClock'

const TIMEZONES = [
  { value: 'America/Sao_Paulo', label: 'Brasil (SP)' },
  { value: 'America/New_York', label: 'New York' },
  { value: 'Europe/London', label: 'London' },
  { value: 'Asia/Tokyo', label: 'Tokyo' },
  { value: 'Australia/Sydney', label: 'Sydney' },
]

export function ClockDemo() {
  const clock = Live.use(LiveClock, { persistState: false })

  return (
    <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-5 my-4">
      <div className="flex items-center justify-between mb-4">
        <span className="text-sm font-semibold text-gray-300">Server Clock</span>
        <span className={`px-2 py-0.5 rounded-full text-xs ${
          clock.$connected ? 'bg-emerald-500/20 text-emerald-300' : 'bg-red-500/20 text-red-300'
        }`}>{clock.$connected ? 'Conectado' : 'Offline'}</span>
      </div>

      {/* Clock display */}
      <div className="text-center mb-5">
        <div className="text-5xl font-mono font-bold bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent tracking-wider">
          {clock.$state.time || '--:--:--'}
        </div>
        <p className="text-gray-400 text-sm mt-2 capitalize">
          {clock.$state.date || '...'}
        </p>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-center gap-2 mb-3">
        <button
          onClick={() => clock.toggleTicking()}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all border ${
            clock.$state.ticking
              ? 'bg-emerald-500/20 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/30'
              : 'bg-red-500/20 border-red-500/30 text-red-300 hover:bg-red-500/30'
          }`}
        >
          {clock.$state.ticking ? 'Pausar' : 'Retomar'}
        </button>
        <select
          value={clock.$state.timezone}
          onChange={(e) => clock.setTimezone({ timezone: e.target.value })}
          className="px-3 py-1.5 bg-white/5 border border-white/20 rounded-lg text-xs text-gray-300 focus:border-purple-500 focus:outline-none"
        >
          {TIMEZONES.map((tz) => (
            <option key={tz.value} value={tz.value} className="bg-slate-900">
              {tz.label}
            </option>
          ))}
        </select>
      </div>

      <details>
        <summary className="text-gray-500 text-xs cursor-pointer">Estado do servidor</summary>
        <pre className="mt-2 p-2 bg-black/40 rounded-lg text-xs text-green-400 overflow-auto">
          {JSON.stringify(clock.$state, null, 2)}
        </pre>
      </details>
    </div>
  )
}

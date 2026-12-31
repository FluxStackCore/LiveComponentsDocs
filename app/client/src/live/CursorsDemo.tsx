'use client'
import { useRef, useCallback } from 'react'
import { Live } from '@/core/client'
import { LiveCursors } from '@server/live/LiveCursors'

export function CursorsDemo() {
  const cursors = Live.use(LiveCursors, {
    room: 'global-cursors',
    persistState: false,
  })

  const areaRef = useRef<HTMLDivElement>(null)
  const lastSent = useRef(0)

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!cursors.$connected) return

    // Throttle: max ~30fps
    const now = Date.now()
    if (now - lastSent.current < 33) return
    lastSent.current = now

    const rect = areaRef.current?.getBoundingClientRect()
    if (!rect) return

    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100

    cursors.move({ x, y })
  }, [cursors.$connected])

  const otherCursors = Object.entries(cursors.$state.cursors || {})

  return (
    <div className="space-y-4">
      {/* Status bar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs ${
            cursors.$connected ? 'bg-emerald-500/20 text-emerald-300' : 'bg-red-500/20 text-red-300'
          }`}>
            <span className={`w-2 h-2 rounded-full ${cursors.$connected ? 'bg-emerald-400' : 'bg-red-400'}`} />
            {cursors.$connected ? 'Conectado' : 'Offline'}
          </span>
          {cursors.$state.myName && (
            <span className="text-xs text-gray-400">
              Voce: <span className="font-semibold" style={{ color: cursors.$state.myColor }}>{cursors.$state.myName}</span>
            </span>
          )}
        </div>
        <span className="text-xs text-gray-500">
          {otherCursors.length} outro{otherCursors.length !== 1 ? 's' : ''} conectado{otherCursors.length !== 1 ? 's' : ''}
        </span>
      </div>

      {/* Canvas area */}
      <div
        ref={areaRef}
        onMouseMove={handleMouseMove}
        className="relative w-full h-[500px] bg-white/[0.02] border border-white/10 rounded-2xl overflow-hidden select-none"
      >
        {/* Grid pattern */}
        <div className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)',
            backgroundSize: '32px 32px',
          }}
        />

        {/* Center hint */}
        {otherCursors.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center">
              <p className="text-gray-500 text-sm mb-1">Mova o mouse aqui</p>
              <p className="text-gray-600 text-xs">Abra esta pagina em outra aba para ver outros cursores</p>
            </div>
          </div>
        )}

        {/* Other cursors */}
        {otherCursors.map(([userId, cursor]) => (
          <div
            key={userId}
            className="absolute pointer-events-none transition-all duration-75 ease-out"
            style={{
              left: `${cursor.x}%`,
              top: `${cursor.y}%`,
              transform: 'translate(-2px, -2px)',
            }}
          >
            {/* Cursor SVG */}
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" className="drop-shadow-lg">
              <path
                d="M5 3L19 12L12 13.5L9 20L5 3Z"
                fill={cursor.color}
                stroke="white"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
            </svg>
            {/* Name label */}
            <div
              className="absolute left-4 top-4 px-2 py-0.5 rounded-md text-[10px] font-semibold text-white whitespace-nowrap shadow-lg"
              style={{ backgroundColor: cursor.color }}
            >
              {cursor.name}
            </div>
          </div>
        ))}
      </div>

      {/* Legend */}
      {otherCursors.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {otherCursors.map(([userId, cursor]) => (
            <span
              key={userId}
              className="inline-flex items-center gap-1.5 px-2 py-1 bg-white/5 border border-white/10 rounded-full text-xs text-gray-300"
            >
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: cursor.color }} />
              {cursor.name}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

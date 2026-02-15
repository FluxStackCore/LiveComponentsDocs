import { useState, useRef, useEffect } from 'react'
import { Outlet } from 'react-router'
import { FaBook, FaGithub, FaMousePointer } from 'react-icons/fa'
import { Live } from '@/core/client'
import { LiveCursors } from '@server/live/LiveCursors'


function CursorOverlay() {
  const cursors = Live.use(LiveCursors, {
    room: 'global-cursors',
    persistState: false,
  })

  const lastSent = useRef(0)
  const connectedRef = useRef(cursors.$connected)
  connectedRef.current = cursors.$connected

  const cursorsRef = useRef(cursors)
  cursorsRef.current = cursors

  // Track last known client (viewport) mouse position
  const lastClientPos = useRef({ x: 0, y: 0 })

  const [scrollY, setScrollY] = useState(window.scrollY)

  useEffect(() => {
    const sendPosition = (pageX: number, pageY: number) => {
      if (!connectedRef.current) return
      const now = Date.now()
      if (now - lastSent.current < 33) return
      lastSent.current = now
      cursorsRef.current.move({ x: pageX, y: pageY })
    }

    const handleMouseMove = (e: MouseEvent) => {
      lastClientPos.current = { x: e.clientX, y: e.clientY }
      sendPosition(e.pageX, e.pageY)
    }

    const handleScroll = () => {
      setScrollY(window.scrollY)
      // Recalculate absolute page position from last known viewport mouse pos + new scroll
      const pageX = lastClientPos.current.x + window.scrollX
      const pageY = lastClientPos.current.y + window.scrollY
      // Force send by resetting throttle
      lastSent.current = 0
      sendPosition(pageX, pageY)
    }

    window.addEventListener('mousemove', handleMouseMove)
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => {
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('scroll', handleScroll)
    }
  }, [])

  const otherCursors = Object.entries(cursors.$state.cursors || {})

  return (
    <div className="fixed inset-0 z-50 pointer-events-none">
      {/* Other cursors — convert absolute page coords to viewport coords */}
      {otherCursors.map(([userId, cursor]) => {
        const viewportX = cursor.x
        const viewportY = cursor.y - scrollY

        return (
          <div
            key={userId}
            className="absolute transition-all duration-75 ease-out"
            style={{
              left: `${viewportX}px`,
              top: `${viewportY}px`,
              transform: 'translate(-2px, -2px)',
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" className="drop-shadow-lg">
              <path
                d="M5 3L19 12L12 13.5L9 20L5 3Z"
                fill={cursor.color}
                stroke="white"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
            </svg>
            <div
              className="absolute left-4 top-4 px-1.5 py-0.5 rounded text-[10px] font-semibold text-white whitespace-nowrap shadow-lg"
              style={{ backgroundColor: cursor.color }}
            >
              {cursor.name}
            </div>
          </div>
        )
      })}

      {/* Connected users count */}
      {otherCursors.length > 0 && (
        <div className="fixed bottom-4 right-4 flex items-center gap-2 px-3 py-1.5 bg-slate-900/80 backdrop-blur-sm border border-white/10 rounded-full text-xs text-gray-300 pointer-events-none">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          {otherCursors.length} cursor{otherCursors.length !== 1 ? 'es' : ''} online
        </div>
      )}
    </div>
  )
}

export function AppLayout() {
  const [cursorsEnabled, setCursorsEnabled] = useState(false)

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {cursorsEnabled && <CursorOverlay />}

      <header className="sticky top-0 z-10 backdrop-blur-md bg-slate-900/60 border-b border-white/10">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between gap-4">
          <div className="text-white font-semibold tracking-wide">
            FluxStack
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCursorsEnabled(!cursorsEnabled)}
              className={`inline-flex items-center gap-2 px-3 py-1.5 border rounded-lg text-sm transition-all ${
                cursorsEnabled
                  ? 'bg-purple-500/20 border-purple-500/40 text-purple-200 hover:bg-purple-500/30'
                  : 'bg-white/10 border-white/20 text-white hover:bg-white/20'
              }`}
              title={cursorsEnabled ? 'Desativar Live Cursors' : 'Ativar Live Cursors'}
            >
              <FaMousePointer />
              Cursors
            </button>
            <a
              href="/swagger"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-3 py-1.5 bg-white/10 border border-white/20 text-white rounded-lg text-sm hover:bg-white/20 transition-all"
            >
              <FaBook />
              Docs
            </a>
            <a
              href="https://github.com/MarcosBrendonDePaula/FluxStack"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-3 py-1.5 bg-white/10 border border-white/20 text-white rounded-lg text-sm hover:bg-white/20 transition-all"
            >
              <FaGithub />
              GitHub
            </a>
          </div>
        </div>
      </header>

      <Outlet />
    </div>
  )
}

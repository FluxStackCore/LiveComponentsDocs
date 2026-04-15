import { useEffect } from 'react'
import { Link, Outlet, useLocation } from 'react-router'
import { FaGithub } from 'react-icons/fa'
import FluxStackLogo from '@client/src/assets/fluxstack.svg'
import faviconSvg from '@client/src/assets/fluxstack-static.svg?raw'
import { useThemeClock } from '../hooks/useThemeClock'
import { useLocale } from '../i18n'

const navItems = [
  { to: '/', label: 'Docs' },
  { to: '/home', label: 'Demos' },
  { to: '/api-test', label: 'API' },
]

// Cache favicon blob URLs by hue to avoid recreating blobs on every navigation.
// Limited to MAX_FAVICON_CACHE entries; old blob URLs are revoked to prevent leaks.
const MAX_FAVICON_CACHE = 20
const faviconUrlCache = new Map<string, string>()

export function AppLayout() {
  const location = useLocation()
  const theme = useThemeClock()
  const { locale, setLocale } = useLocale()

  useEffect(() => {
    const current = navItems.find(item => item.to === location.pathname)
    document.title = current ? `${current.label} - FluxStack` : 'FluxStack'

    // Dynamic favicon with hue-rotate based on theme clock
    const hue = `${Math.round(theme.baseHue - 270)}deg`
    let url = faviconUrlCache.get(hue)
    if (!url) {
      // Evict oldest entry if cache is full, revoking blob URL to free memory
      if (faviconUrlCache.size >= MAX_FAVICON_CACHE) {
        const oldestKey = faviconUrlCache.keys().next().value!
        const oldestUrl = faviconUrlCache.get(oldestKey)!
        URL.revokeObjectURL(oldestUrl)
        faviconUrlCache.delete(oldestKey)
      }
      const colored = faviconSvg.replace(
        '<svg ',
        `<svg style="filter: hue-rotate(${hue})" `
      )
      const blob = new Blob([colored], { type: 'image/svg+xml' })
      url = URL.createObjectURL(blob)
      faviconUrlCache.set(hue, url)
    }
    let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
    if (!link) {
      link = document.createElement('link')
      link.rel = 'icon'
      document.head.appendChild(link)
    }
    link.type = 'image/svg+xml'
    link.href = url
  }, [location.pathname, theme.baseHue])

  return (
    <div className="min-h-screen text-white flex flex-col bg-[#08080f]">
      <header className="sticky top-0 z-50 backdrop-blur-xl bg-[#08080f]/90 border-b border-white/[0.06] h-14">
        <div className="h-full max-w-[1800px] mx-auto px-4 sm:px-6 flex items-center justify-between">
          {/* Left: Logo + Nav */}
          <div className="flex items-center gap-6">
            <Link to="/" className="flex items-center gap-2.5 font-semibold">
              <img
                src={FluxStackLogo}
                alt="FluxStack"
                className="w-7 h-7"
                style={{
                  filter: `hue-rotate(${theme.baseHue - 270}deg) drop-shadow(0 0 6px ${theme.primaryGlow})`,
                }}
              />
              <span className="text-sm font-bold tracking-wide bg-clip-text text-transparent" style={{ backgroundImage: theme.gradientPrimary }}>
                FluxStack
              </span>
              <span className="text-[10px] font-mono text-gray-600 ml-0.5">v0.8.0</span>
            </Link>

            <div className="hidden sm:flex items-center h-full">
              <div className="h-4 w-px bg-white/[0.08] mr-4" />
              <nav className="flex items-center gap-1">
                {navItems.map((item) => {
                  const active = location.pathname === item.to
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                        active
                          ? 'text-white bg-white/[0.08]'
                          : 'text-gray-500 hover:text-gray-300 hover:bg-white/[0.04]'
                      }`}
                    >
                      {item.label}
                    </Link>
                  )
                })}
              </nav>
            </div>
          </div>

          {/* Right: Links */}
          <div className="flex items-center gap-1">
            <a
              href="/swagger"
              target="_blank"
              rel="noopener noreferrer"
              className="px-2.5 py-1.5 text-[11px] font-mono text-gray-500 hover:text-gray-300 hover:bg-white/[0.04] rounded-md transition-all"
            >
              /swagger
            </a>
            <button
              onClick={() => setLocale(locale === 'pt' ? 'en' : 'pt')}
              className="px-2 py-1.5 text-[11px] font-mono text-gray-500 hover:text-gray-300 hover:bg-white/[0.04] rounded-md transition-all border border-white/[0.06]"
              title={locale === 'pt' ? 'Switch to English' : 'Mudar para Portugues'}
            >
              {locale === 'pt' ? 'EN' : 'PT'}
            </button>
            <a
              href="https://github.com/FluxStackCore/fluxstack-live"
              target="_blank"
              rel="noopener noreferrer"
              className="p-2 text-gray-500 hover:text-gray-300 hover:bg-white/[0.04] rounded-md transition-all"
            >
              <FaGithub size={14} />
            </a>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>
    </div>
  )
}

'use client'
import { FaGithub } from 'react-icons/fa'
import FluxStackLogo from '@client/src/assets/fluxstack.svg'
import { RscLink } from '../framework/RscLink'
import { useLocale } from '../i18n'

const navItems = [
  { to: '/', label: 'Docs' },
  { to: '/home', label: 'Demos' },
  { to: '/api-test', label: 'API' },
]

export function SiteHeader({ active }: { active: string }) {
  const { locale, setLocale } = useLocale()
  return (
    <header className="sticky top-0 z-50 backdrop-blur-xl bg-[#08080f]/90 border-b border-white/[0.06] h-14">
      <div className="h-full max-w-[1800px] mx-auto px-4 sm:px-6 flex items-center justify-between">
        {/* Left: Logo + Nav */}
        <div className="flex items-center gap-6">
          <RscLink href="/" className="flex items-center gap-2.5 font-semibold">
            <img
              src={FluxStackLogo}
              alt="FluxStack"
              className="w-7 h-7"
            />
            <span className="text-sm font-bold tracking-wide bg-clip-text text-transparent bg-theme-gradient">
              FluxStack
            </span>
            <span className="text-[10px] font-mono text-gray-600 ml-0.5">v0.12.2</span>
          </RscLink>

          <div className="hidden sm:flex items-center h-full">
            <div className="h-4 w-px bg-white/[0.08] mr-4" />
            <nav className="flex items-center gap-1">
              {navItems.map((item) => {
                const isActive = active === item.to
                return (
                  <RscLink
                    key={item.to}
                    href={item.to}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                      isActive
                        ? 'text-white bg-white/[0.08]'
                        : 'text-gray-500 hover:text-gray-300 hover:bg-white/[0.04]'
                    }`}
                  >
                    {item.label}
                  </RscLink>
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
  )
}

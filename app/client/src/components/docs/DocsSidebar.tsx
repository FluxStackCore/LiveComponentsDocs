import { useState, useEffect, useRef, useCallback } from 'react'

// ─── Types ──────────────────────────────────────────────────────────────────────

interface SidebarItem {
  id: string
  label: string
}

interface SidebarSection {
  title: string
  items: SidebarItem[]
  defaultCollapsed?: boolean
}

export interface DocsSidebarProps {
  activeSection: string
  onNavigate: (sectionId: string) => void
  className?: string
  mobileOpen?: boolean
  onMobileClose?: () => void
}

// ─── Sidebar Data ───────────────────────────────────────────────────────────────

const sections: SidebarSection[] = [
  {
    title: 'Getting Started',
    items: [
      { id: 'overview', label: 'Overview' },
      { id: 'architecture', label: 'Architecture' },
      { id: 'packages', label: 'Packages' },
      { id: 'installation', label: 'Installation' },
    ],
  },
  {
    title: 'Server',
    items: [
      { id: 'framework-setup', label: 'Framework Setup' },
      { id: 'server-component', label: 'Server Component' },
      { id: 'result', label: 'Result' },
      { id: 'lifecycle', label: 'Lifecycle Hooks' },
      { id: 'constructor', label: 'Constructor' },
    ],
  },
  {
    title: 'State',
    items: [
      { id: 'direct-access', label: 'Direct Access' },
      { id: 'set-state', label: 'setState' },
      { id: 'set-value', label: 'setValue' },
      { id: 'field-binding', label: 'Field Binding' },
    ],
  },
  {
    title: 'Rooms',
    items: [
      { id: 'rooms', label: 'Room System' },
      { id: 'room-emit', label: 'Emit Events' },
      { id: 'room-listen', label: 'Listen Events' },
      { id: 'room-demo', label: 'Room Demo' },
      { id: 'cursors-demo', label: 'Cursors Demo' },
      { id: 'room-flow', label: 'Room Flow' },
      { id: 'typed-rooms', label: 'Typed Rooms (LiveRoom)' },
    ],
  },
  {
    title: 'Advanced',
    items: [
      { id: 'server-tasks', label: 'Server Tasks' },
      { id: 'state-signing', label: 'State Signing' },
      { id: 'cluster-overview', label: 'Cluster Overview' },
      { id: 'cluster-setup', label: 'Cluster Setup' },
      { id: 'cluster-keys', label: 'Cluster Keys' },
      { id: 'cluster-failover', label: 'Failover' },
      { id: 'cluster-custom', label: 'Custom Adapter' },
    ],
  },
  {
    title: 'API Reference',
    items: [
      { id: 'client-api', label: 'Client API' },
      { id: 'server-api', label: 'Server API' },
      { id: 'rules', label: 'Rules' },
    ],
    defaultCollapsed: true,
  },
]

// ─── Chevron Icon ───────────────────────────────────────────────────────────────

function ChevronIcon({ expanded }: { expanded: boolean }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      className={`transition-transform duration-200 ${expanded ? 'rotate-90' : 'rotate-0'}`}
    >
      <path
        d="M6 4l4 4-4 4"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

// ─── Section Component ──────────────────────────────────────────────────────────

function SidebarSectionGroup({
  section,
  activeSection,
  onNavigate,
}: {
  section: SidebarSection
  activeSection: string
  onNavigate: (id: string) => void
}) {
  const [expanded, setExpanded] = useState(!section.defaultCollapsed)
  const contentRef = useRef<HTMLDivElement>(null)
  const [contentHeight, setContentHeight] = useState<number | undefined>(
    section.defaultCollapsed ? 0 : undefined,
  )

  // Measure content height for animation
  useEffect(() => {
    if (!contentRef.current) return
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (expanded) {
          setContentHeight(entry.contentRect.height)
        }
      }
    })
    observer.observe(contentRef.current)
    return () => observer.disconnect()
  }, [expanded])

  useEffect(() => {
    if (expanded && contentRef.current) {
      setContentHeight(contentRef.current.scrollHeight)
    } else {
      setContentHeight(0)
    }
  }, [expanded])

  const isActiveInSection = section.items.some((item) => item.id === activeSection)

  return (
    <div className="mb-1">
      {/* Section header */}
      <button
        onClick={() => setExpanded((prev) => !prev)}
        className={`
          flex w-full items-center gap-2 rounded-md px-3 py-2
          text-xs font-semibold uppercase tracking-wider
          transition-colors duration-150
          ${
            isActiveInSection && !expanded
              ? 'text-violet-400'
              : 'text-slate-400 hover:text-slate-200'
          }
          hover:bg-white/[0.04]
        `}
      >
        <ChevronIcon expanded={expanded} />
        <span>{section.title}</span>
      </button>

      {/* Collapsible items */}
      <div
        className="overflow-hidden transition-[max-height] duration-300 ease-in-out"
        style={{ maxHeight: expanded ? (contentHeight ?? 'none') : 0 }}
      >
        <div ref={contentRef} className="py-0.5">
          {section.items.map((item) => {
            const isActive = item.id === activeSection
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`
                  group flex w-full items-center rounded-md
                  py-1.5 pl-9 pr-3 text-[13px]
                  transition-all duration-150
                  ${
                    isActive
                      ? 'bg-violet-500/10 text-violet-300 font-medium'
                      : 'text-slate-400 hover:bg-white/[0.04] hover:text-slate-200'
                  }
                `}
              >
                {/* Active indicator bar */}
                <span
                  className={`
                    mr-3 h-4 w-[2px] rounded-full transition-all duration-200
                    ${isActive ? 'bg-violet-400 opacity-100' : 'bg-transparent opacity-0 group-hover:bg-slate-600 group-hover:opacity-100'}
                  `}
                />
                {item.label}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

// ─── Main Sidebar ───────────────────────────────────────────────────────────────

export function DocsSidebar({
  activeSection,
  onNavigate,
  className = '',
  mobileOpen = false,
  onMobileClose,
}: DocsSidebarProps) {
  const sidebarRef = useRef<HTMLElement>(null)

  // Close mobile drawer on Escape
  useEffect(() => {
    if (!mobileOpen) return
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onMobileClose?.()
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [mobileOpen, onMobileClose])

  // Lock body scroll when mobile drawer is open
  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [mobileOpen])

  const handleNavigate = useCallback(
    (id: string) => {
      onNavigate(id)
      // Close mobile drawer after navigation
      onMobileClose?.()
    },
    [onNavigate, onMobileClose],
  )

  const sidebarContent = (
    <>
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-white/[0.06]">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-500/15">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path
              d="M4 19.5v-15A2.5 2.5 0 016.5 2H20v20H6.5a2.5 2.5 0 010-5H20"
              stroke="#a78bfa"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <div>
          <span className="text-sm font-semibold text-slate-100 tracking-tight">
            Docs
          </span>
          <span className="ml-2 text-[10px] font-medium text-violet-400/80 bg-violet-500/10 px-1.5 py-0.5 rounded-full">
            live
          </span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto overscroll-contain px-2 py-3 custom-scrollbar">
        {sections.map((section) => (
          <SidebarSectionGroup
            key={section.title}
            section={section}
            activeSection={activeSection}
            onNavigate={handleNavigate}
          />
        ))}
      </nav>

      {/* Footer */}
      <div className="border-t border-white/[0.06] px-4 py-3">
        <span className="text-[11px] text-slate-500">
          @fluxstack/live
        </span>
      </div>
    </>
  )

  return (
    <>
      {/* ── Desktop Sidebar ── */}
      <aside
        ref={sidebarRef}
        className={`
          hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:left-0
          w-[260px] z-40
          bg-[#0a0a12]/80 backdrop-blur-xl
          border-r border-white/[0.06]
          ${className}
        `}
      >
        {sidebarContent}
      </aside>

      {/* ── Mobile Overlay ── */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={onMobileClose}
          aria-hidden="true"
        />
      )}

      {/* ── Mobile Drawer ── */}
      <aside
        className={`
          fixed inset-y-0 left-0 z-50 flex flex-col
          w-[280px]
          bg-[#0a0a12]/95 backdrop-blur-xl
          border-r border-white/[0.06]
          shadow-2xl shadow-black/50
          transition-transform duration-300 ease-in-out
          lg:hidden
          ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}
        `}
      >
        {/* Mobile close button */}
        <button
          onClick={onMobileClose}
          className="absolute top-4 right-3 p-1.5 rounded-md text-slate-400 hover:text-slate-200 hover:bg-white/[0.06] transition-colors"
          aria-label="Close sidebar"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <path
              d="M18 6L6 18M6 6l12 12"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        {sidebarContent}
      </aside>

      {/* ── Scrollbar Styles ── */}
      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.08);
          border-radius: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(255, 255, 255, 0.15);
        }
      `}</style>
    </>
  )
}

// ─── Hook: useActiveSection (IntersectionObserver) ──────────────────────────────

/** Returns the currently visible section ID based on scroll position. */
export function useActiveSection(sectionIds: string[]): string {
  const [activeId, setActiveId] = useState(sectionIds[0] ?? '')

  useEffect(() => {
    if (sectionIds.length === 0) return

    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter(Boolean) as HTMLElement[]

    if (elements.length === 0) return

    const observer = new IntersectionObserver(
      (entries) => {
        // Find the topmost visible entry
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)

        if (visible.length > 0) {
          setActiveId(visible[0].target.id)
        }
      },
      {
        rootMargin: '-80px 0px -60% 0px',
        threshold: 0,
      },
    )

    elements.forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [sectionIds])

  return activeId
}

/** All section item IDs for use with useActiveSection. */
export const allSectionIds = sections.flatMap((s) => s.items.map((i) => i.id))

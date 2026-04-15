import type { ReactNode } from 'react'

interface HlProps {
  children: ReactNode
}

export function Hl({ children }: HlProps) {
  return (
    <code className="rounded-md border border-white/[0.08] bg-white/[0.04] px-1.5 py-0.5 font-mono text-[0.85em] text-violet-300">
      {children}
    </code>
  )
}

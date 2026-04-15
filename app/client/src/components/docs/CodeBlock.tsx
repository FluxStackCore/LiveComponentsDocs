import { useState, useCallback, type ReactNode } from 'react'

interface CodeBlockProps {
  children: ReactNode
  title?: string
  language?: string
}

export function CodeBlock({ children, title, language }: CodeBlockProps) {
  const [copied, setCopied] = useState(false)

  const handleCopy = useCallback(() => {
    const text =
      typeof children === 'string'
        ? children
        : (document.querySelector('[data-codeblock-content]') as HTMLElement)
            ?.innerText ?? ''

    navigator.clipboard.writeText(text).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }, [children])

  return (
    <div className="group relative my-4 rounded-xl border border-white/[0.08] bg-[#0a0a1a] overflow-hidden">
      {/* Header */}
      {(title || language) && (
        <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-2">
          <div className="flex items-center gap-3">
            {/* Decorative dots */}
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-white/10" />
              <span className="h-2.5 w-2.5 rounded-full bg-white/10" />
              <span className="h-2.5 w-2.5 rounded-full bg-white/10" />
            </div>
            {title && (
              <span className="text-xs font-medium text-white/40">{title}</span>
            )}
          </div>
          {language && (
            <span className="rounded-md bg-violet-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-violet-400">
              {language}
            </span>
          )}
        </div>
      )}

      {/* Copy button */}
      <button
        onClick={handleCopy}
        className="absolute right-3 top-2.5 z-10 rounded-lg border border-white/[0.08] bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-white/30 opacity-0 backdrop-blur-sm transition-all hover:border-violet-500/30 hover:bg-violet-500/10 hover:text-violet-300 group-hover:opacity-100"
        style={title || language ? { top: '2.75rem' } : undefined}
      >
        {copied ? 'Copied!' : 'Copy'}
      </button>

      {/* Code content */}
      <pre
        data-codeblock-content
        className="overflow-x-auto p-4 font-mono text-sm leading-relaxed text-white/80"
      >
        {children}
      </pre>
    </div>
  )
}

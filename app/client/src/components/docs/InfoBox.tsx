import type { ReactNode } from 'react'

type InfoBoxVariant = 'info' | 'warning' | 'tip'

interface InfoBoxProps {
  variant?: InfoBoxVariant
  title?: string
  children: ReactNode
}

const variantStyles: Record<
  InfoBoxVariant,
  { border: string; bg: string; icon: string; iconColor: string; titleColor: string }
> = {
  info: {
    border: 'border-l-violet-500',
    bg: 'bg-violet-500/[0.04]',
    icon: 'i',
    iconColor: 'text-violet-400 bg-violet-500/15 border-violet-500/20',
    titleColor: 'text-violet-300',
  },
  warning: {
    border: 'border-l-amber-500',
    bg: 'bg-amber-500/[0.04]',
    icon: '!',
    iconColor: 'text-amber-400 bg-amber-500/15 border-amber-500/20',
    titleColor: 'text-amber-300',
  },
  tip: {
    border: 'border-l-emerald-500',
    bg: 'bg-emerald-500/[0.04]',
    icon: '*',
    iconColor: 'text-emerald-400 bg-emerald-500/15 border-emerald-500/20',
    titleColor: 'text-emerald-300',
  },
}

const defaultTitles: Record<InfoBoxVariant, string> = {
  info: 'Info',
  warning: 'Warning',
  tip: 'Tip',
}

export function InfoBox({ variant = 'info', title, children }: InfoBoxProps) {
  const style = variantStyles[variant]
  const displayTitle = title ?? defaultTitles[variant]

  return (
    <div
      className={`my-4 rounded-xl border border-white/[0.06] border-l-[3px] ${style.border} ${style.bg} backdrop-blur-sm`}
    >
      <div className="flex gap-3 p-4">
        {/* Icon */}
        <div
          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border text-xs font-bold ${style.iconColor}`}
        >
          {style.icon}
        </div>

        {/* Content */}
        <div className="min-w-0 flex-1">
          <p className={`mb-1 text-sm font-semibold ${style.titleColor}`}>
            {displayTitle}
          </p>
          <div className="text-sm leading-relaxed text-white/60">{children}</div>
        </div>
      </div>
    </div>
  )
}

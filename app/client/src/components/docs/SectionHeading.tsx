import type { ReactNode } from 'react'

interface SectionHeadingProps {
  id: string
  as?: 'h2' | 'h3'
  children: ReactNode
}

const sizeStyles = {
  h2: 'text-2xl font-bold',
  h3: 'text-lg font-semibold',
}

const barStyles = {
  h2: 'h-7 w-1 rounded-full bg-gradient-to-b from-violet-500 to-purple-600',
  h3: 'h-5 w-0.5 rounded-full bg-violet-500/60',
}

export function SectionHeading({
  id,
  as: Tag = 'h2',
  children,
}: SectionHeadingProps) {
  return (
    <Tag
      id={id}
      className={`group mt-10 mb-4 flex scroll-mt-24 items-center gap-3 text-white/90 ${sizeStyles[Tag]}`}
    >
      {/* Decorative left bar */}
      <span className={barStyles[Tag]} aria-hidden />

      <span>{children}</span>

      {/* Anchor link on hover */}
      <a
        href={`#${id}`}
        className="ml-1 text-violet-500/0 transition-colors group-hover:text-violet-500/50"
        aria-label={`Link to ${typeof children === 'string' ? children : id}`}
      >
        #
      </a>
    </Tag>
  )
}

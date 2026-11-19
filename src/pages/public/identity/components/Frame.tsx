// src/pages/public/identity/components/Frame.tsx
import type { ReactNode } from 'react'

export type FrameTier = 'i' | 'ii' | 'iii' | 'iv'

const DOUBLE: Record<FrameTier, boolean> = { i: true, ii: true, iii: false, iv: false }

/**
 * Museum frame. Tiers I–II: double bevel (outer lit top-right, inner lit bottom-left).
 * Tiers III–IV: single bevel. Layers: 1px line · gradient · 1px line · gradient · 1px line.
 */
export function Frame({
  tier,
  round = false,
  className = '',
  contentClassName = '',
  children,
}: {
  tier: FrameTier
  round?: boolean
  className?: string
  contentClassName?: string
  children: ReactNode
}) {
  const content = <div className={`frame__content ${contentClassName}`}>{children}</div>
  return (
    <div className={`frame frame--${tier} ${round ? 'frame--round' : ''} ${className}`}>
      {DOUBLE[tier] ? <div className="frame__inner">{content}</div> : content}
    </div>
  )
}

// src/pages/public/identity/components/PillarCap.tsx
import { useId } from 'react'

/**
 * Classical capital (top) / base (bottom) of the section pillar, drawn as SVG.
 * The box is 125% of the shaft width (overhang 12.5% each side), so in viewBox units
 * the shaft spans x 10 → 90. The base is the capital flipped vertically.
 *
 *   abacus  ▬▬▬▬▬▬▬▬▬▬   0–10  full width, strong bevel
 *   echinus  ╲▁▁▁▁▁▁╱   10–22  tapering curve, soft bevel
 *   astragal  ▭▭▭▭▭▭    22–27  ring, slightly wider than the shaft
 *   neck      ▒▒▒▒▒▒    27–34  shaft width, pillar-gap gradient
 */
export function PillarCap({ position }: { position: 'top' | 'bottom' }) {
  const id = useId().replace(/:/g, '')
  const g = (n: string) => `${n}-${id}`
  return (
    <svg
      className={`pillar-cap pillar-cap--${position}`}
      viewBox="0 0 100 34"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={g('abacus')} x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#3a3a3a" />
        </linearGradient>
        <linearGradient id={g('echinus')} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#9a9a9a" />
        </linearGradient>
        <linearGradient id={g('ring')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#d6d6d6" />
        </linearGradient>
        <linearGradient id={g('neck')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d6d6d6" />
          <stop offset="1" stopColor="#7a7a7a" />
        </linearGradient>
      </defs>
      <g className="pillar-cap__lines">
        <rect x="0.5" y="0.5" width="99" height="9.5" fill={`url(#${g('abacus')})`} />
        <path d="M4 10 L96 10 C93 15 91 19 90 22 L10 22 C9 19 7 15 4 10 Z" fill={`url(#${g('echinus')})`} />
        <rect x="8" y="22" width="84" height="5" fill={`url(#${g('ring')})`} />
        <rect x="10" y="27" width="80" height="7.5" fill={`url(#${g('neck')})`} />
      </g>
    </svg>
  )
}

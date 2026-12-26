// src/pages/public/passion/components/DeviceLines.tsx
import { memo } from 'react'
import type { CSSProperties } from 'react'

/** Start x, y and end x, y in % of the part, then when it starts and how long it takes (s). */
type Line = [x1: number, y1: number, x2: number, y2: number, delay: number, duration: number]

/** The four sides of a part, one after the other, clockwise from the top left: each starts where and when the last ends. */
const sides = (start: number, step: number): Line[] => [
  [0, 0, 100, 0, start, step],
  [100, 0, 100, 100, start + step, step],
  [100, 100, 0, 100, start + step * 2, step],
  [0, 100, 0, 0, start + step * 3, step],
]

const PARTS = {
  body: sides(0, 0.28),
  screen: sides(1, 0.2),
  base: sides(1.65, 0.16),
  keys: [
    ...[0, 100 / 3, 200 / 3, 100].map((y, i): Line => [0, y, 100, y, 2.1 + i * 0.05, 0.3]),
    ...Array.from({ length: 11 }, (_, i): Line => [i * 10, 0, i * 10, 100, 2.2 + i * 0.03, 0.25]),
  ],
  trackpad: sides(2.35, 0.08),
  front: sides(2.3, 0.1),
} satisfies Record<string, Line[]>

interface DeviceLinesProps {
  part: keyof typeof PARTS
}

/** Outline of one part of the hero device being drawn; lies exactly on the part's CSS border. */
export const DeviceLines = memo(function DeviceLines({ part }: DeviceLinesProps) {
  return (
    <svg className={`passion-draw passion-draw--${part}`} aria-hidden="true" focusable="false">
      {PARTS[part].map(([x1, y1, x2, y2, delay, duration], i) => (
        <line
          key={i}
          x1={`${x1}%`}
          y1={`${y1}%`}
          x2={`${x2}%`}
          y2={`${y2}%`}
          pathLength={1}
          style={{ '--draw-delay': `${delay.toFixed(2)}s`, '--draw-time': `${duration}s` } as CSSProperties}
        />
      ))}
    </svg>
  )
})

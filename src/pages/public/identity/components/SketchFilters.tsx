// src/pages/public/identity/components/SketchFilters.tsx
import { memo } from 'react'

/** The steps from sketch to real. `body` = how much of the real element shows through.
 *  Each step has its own `seed`, so the lines tremble like redrawn pencil strokes. */
const STEPS = [
  { step: 1, seed: 3, wobble: 4, body: 0, text: 0.4 },
  { step: 2, seed: 11, wobble: 3.5, body: 0.08, text: 0.5 },
  { step: 3, seed: 24, wobble: 2.5, body: 0.35, text: 0.65 },
  { step: 4, seed: 37, wobble: 1.5, body: 0.7, text: 0.85 },
]

/**
 * SVG filters behind the entrance of the page (see "Entrance" in identity.css).
 * sketch-ink-N:  outlines found in the element itself, drawn in pencil, for pictures and frames.
 * sketch-text-N: the letters in light, grainy pencil; outlines would clog small type.
 */
export const SketchFilters = memo(function SketchFilters() {
  return (
    <svg className="sketch-filters" width="0" height="0" aria-hidden="true" focusable="false">
      {STEPS.map(({ step, seed, wobble, body, text }) => (
        <g key={step}>
          <filter id={`sketch-ink-${step}`} x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
            {/* brightness and shape as one height map; its edges are the pencil lines */}
            <feColorMatrix
              in="SourceGraphic"
              values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0.2 0.3 0.1 0.4 0"
              result="tone"
            />
            <feMorphology in="tone" operator="dilate" radius="1" result="grown" />
            <feComposite in="grown" in2="tone" operator="arithmetic" k1="0" k2="1" k3="-1" k4="0" />
            <feComponentTransfer result="edges">
              <feFuncA type="linear" slope="2.4" intercept="-0.08" />
            </feComponentTransfer>
            <feFlood style={{ floodColor: 'var(--i-text)' }} />
            <feComposite in2="edges" operator="in" result="lines" />
            <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="1" seed={seed} />
            <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  2.4 0 0 0 -0.35" result="grain" />
            <feComposite in="lines" in2="grain" operator="in" result="pencil" />
            <feComponentTransfer in="SourceGraphic" result="body">
              <feFuncA type="linear" slope={body} />
            </feComponentTransfer>
            <feMerge result="drawing">
              <feMergeNode in="body" />
              <feMergeNode in="pencil" />
            </feMerge>
            <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed={seed} result="shake" />
            <feDisplacementMap in="drawing" in2="shake" scale={wobble} xChannelSelector="R" yChannelSelector="G" />
          </filter>
          <filter id={`sketch-text-${step}`} x="-5%" y="-10%" width="110%" height="120%" colorInterpolationFilters="sRGB">
            <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="1" seed={seed} />
            <feColorMatrix values={`0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1.6 0 0 0 ${text - 0.75}`} result="grain" />
            <feComposite in="SourceGraphic" in2="grain" operator="in" result="pencil" />
            <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="1" seed={seed} result="shake" />
            <feDisplacementMap in="pencil" in2="shake" scale={wobble * 0.6} xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </g>
      ))}
    </svg>
  )
})

// src/pages/public/identity/components/GalleryBackground.tsx
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from 'react'

/** Fired by ChibiIdentity: detail = true when the chibi starts raging, false when it lands. */
export const CHIBI_RAGE_EVENT = 'identity-chibi-rage'

type BgFrame = {
  id: number
  depth: number // 0 = center (small, faint, slow) … 1 = edge (big, clear, fast)
  baseX: number
  y: number
  w: number
  h: number
  speed: number
  opacity: number
  glyph: number
  eyeDelay: number // stagger for the icon → eye morph
  blinkDelay: number
  blinkDur: number
}

const ASPECTS = [1, 0.75, 1.33, 0.8, 1.25, 0.66, 1.5]

/** What hangs in the frames: code, database, terminal, braces, chart, network. */
const GLYPHS = [
  <path key="code" d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16" />,
  <g key="db"><ellipse cx="12" cy="6" rx="7" ry="2.5" /><path d="M5 6v12c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5V6M5 12c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5" /></g>,
  <path key="term" d="M3 5h18v14H3zM7 10l3 2-3 2M12 15h5" />,
  <path key="brace" d="M9 4c-2 0-3 1-3 3v2c0 1.5-1 3-2.5 3C5 12 6 13.5 6 15v2c0 2 1 3 3 3M15 4c2 0 3 1 3 3v2c0 1.5 1 3 2.5 3-1.5 0-2.5 1.5-2.5 3v2c0 2-1 3-3 3" />,
  <g key="chart"><path d="M4 20V4M4 20h16" /><path d="M8 16v-4M12 16V8M16 16v-6" /></g>,
  <g key="node"><circle cx="6" cy="6" r="2.5" /><circle cx="18" cy="8" r="2.5" /><circle cx="10" cy="18" r="2.5" /><path d="M8 7l7.6 1M7 8.3l2.2 7.4M16.4 10l-4.6 6.3" /></g>,
]

function rand(a: number, b: number) {
  return a + Math.random() * (b - a)
}

function generate(count: number, vw: number, vh: number, maxScroll: number): BgFrame[] {
  const frames: BgFrame[] = []
  for (let i = 0; i < count; i++) {
    const depth = Math.pow(Math.random(), 1.8) // biased toward 0: the farther (center), the more frames
    const base = 28 + depth * depth * 120
    const aspect = ASPECTS[Math.floor(Math.random() * ASPECTS.length)]
    const w = aspect >= 1 ? base * aspect : base
    const h = aspect >= 1 ? base : base / aspect
    const speed = 0.12 + depth * 0.88
    // distance from vertical center grows with depth; edge frames may sit up to ~80% off-screen
    const dist = (0.06 + depth * 0.5) * vh
    const y = vh / 2 + (Math.random() < 0.5 ? -1 : 1) * dist - h / 2 + rand(-0.04, 0.04) * vh
    const travel = maxScroll * speed + vw
    frames.push({
      id: i,
      depth,
      baseX: rand(-w * 0.5, travel - w * 0.5),
      y,
      w,
      h,
      speed,
      opacity: 0.05 + depth * 0.4,
      glyph: Math.floor(Math.random() * GLYPHS.length),
      eyeDelay: rand(0, 1800),
      blinkDelay: rand(0, 4),
      blinkDur: rand(2.6, 5.5),
    })
  }
  return frames.sort((a, b) => a.depth - b.depth)
}

function Eye() {
  return (
    <svg className="gallery-bg__eye" viewBox="0 0 48 44" aria-hidden="true">
      <g className="gallery-bg__eye-open">
        <path d="M2 22C9 1 39 1 46 22 39 43 9 43 2 22z" fill="currentColor" stroke="currentColor" strokeWidth="2" />
        <circle className="gallery-bg__eye-hole" cx="24" cy="22" r="11" fill="none" strokeWidth="2" />
        <circle className="gallery-bg__eye-hole gallery-bg__eye-pupil" cx="24" cy="22" r="2.6" />
      </g>
    </svg>
  )
}

/** Entrance delay (ms) of every frame on the first screen, from left to right; the rest need none. */
function entranceDelays(frames: BgFrame[], start: number, spread: number): Map<number, number> {
  const onScreen = frames.filter((f) => f.baseX < window.innerWidth).sort((a, b) => a.baseX - b.baseX)
  const step = spread / Math.max(1, onScreen.length - 1)
  return new Map(onScreen.map((f, i) => [f.id, Math.round(start + i * step)]))
}

interface GalleryBackgroundProps {
  scrollerRef: RefObject<HTMLDivElement>
  /** When the first frame appears, and how long until the last one does (ms). */
  entranceDelay: number
  entranceMs: number
}

export function GalleryBackground({ scrollerRef, entranceDelay, entranceMs }: GalleryBackgroundProps) {
  const [frames, setFrames] = useState<BgFrame[]>([])
  const [rage, setRage] = useState(false)
  const delays = useMemo(() => entranceDelays(frames, entranceDelay, entranceMs), [frames, entranceDelay, entranceMs])
  const nodes = useRef<(HTMLDivElement | null)[]>([])

  // (re)scatter on mount and on resize — new layout on every refresh
  useEffect(() => {
    const build = () => {
      const el = scrollerRef.current
      const vw = window.innerWidth
      const vh = window.innerHeight
      const maxScroll = el ? Math.max(0, el.scrollWidth - el.clientWidth) : vw * 4
      const count = Math.round(Math.min(110, 24 + ((maxScroll + vw) / vw) * 14))
      setFrames(generate(count, vw, vh, maxScroll))
    }
    const raf = requestAnimationFrame(build)
    window.addEventListener('resize', build)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', build)
    }
  }, [scrollerRef])

  // parallax: deeper (center) frames move less.
  // Layout effect: new frames must be in place before they are painted, not at the top left
  useLayoutEffect(() => {
    const el = scrollerRef.current
    if (!el) return
    let raf = 0
    const apply = () => {
      raf = 0
      const sl = el.scrollLeft
      frames.forEach((f, i) => {
        const n = nodes.current[i]
        if (n) n.style.transform = `translate3d(${(f.baseX - sl * f.speed).toFixed(1)}px, ${f.y.toFixed(1)}px, 0)`
      })
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(apply)
    }
    apply()
    el.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      el.removeEventListener('scroll', onScroll)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [frames, scrollerRef])

  // chibi rage → icons become eyes
  useEffect(() => {
    const on = (e: Event) => setRage(Boolean((e as CustomEvent<boolean>).detail))
    window.addEventListener(CHIBI_RAGE_EVENT, on)
    return () => window.removeEventListener(CHIBI_RAGE_EVENT, on)
  }, [])

  return (
    <div className={`gallery-bg ${rage ? 'is-rage' : ''}`} aria-hidden="true">
      {frames.map((f, i) => (
        <div
          key={f.id}
          ref={(n) => {
            nodes.current[i] = n
          }}
          className={`gallery-bg__item${delays.has(f.id) ? ' gallery-bg__item--entering' : ''}`}
          style={
            {
              width: f.w,
              height: f.h,
              '--fade': (1 - f.opacity).toFixed(3),
              '--sketch-delay': `${delays.get(f.id) ?? 0}ms`,
            } as CSSProperties
          }
        >
          <div className="frame frame--bg">
            <div className="frame__inner">
              <div
                className="frame__content gallery-bg__content"
                style={
                  {
                    '--eye-delay': `${f.eyeDelay}ms`,
                    '--blink-delay': `${f.blinkDelay}s`,
                    '--blink-dur': `${f.blinkDur}s`,
                  } as CSSProperties
                }
              >
                <div className="gallery-bg__icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    {GLYPHS[f.glyph]}
                  </svg>
                </div>
                <Eye />
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

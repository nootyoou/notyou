// src/pages/public/intellect/components/ExpandingCarousel.tsx
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'
import { CarouselPanel } from './CarouselPanel'
import type { CarouselItem } from './CarouselPanel'

interface ExpandingCarouselProps {
  /** Section heading, e.g. "Certifications". */
  title: string
  items: CarouselItem[]
  /** Which item starts in the centre. */
  initialIndex?: number
}

const SWIPE_PX = 40
/** Delay between single steps when jumping several items at once. */
const STEP_MS = 140

const mod = (a: number, n: number) => ((a % n) + n) % n

/** Layout per screen size: side panels shown on each side, strip width, gap. */
function readLayout() {
  if (window.matchMedia('(max-width: 768px)').matches) return { side: 1, strip: 26, gap: 8 }
  if (window.matchMedia('(max-width: 1024px)').matches) return { side: 2, strip: 64, gap: 12 }
  return { side: 3, strip: 64, gap: 12 }
}

/**
 * Infinite carousel of expanding panels. The centre item is open (a 16:9 picture, as
 * wide as the strips allow; click it for the details modal); slim strips peek on each side. Every panel is placed in px
 * and moved with transform, and one hidden panel waits just outside each edge, so a step
 * slides everything over instead of popping panels in and out.
 */
export function ExpandingCarousel({ title, items, initialIndex = 0 }: ExpandingCarouselProps) {
  const n = items.length
  // unbounded position: panels are keyed by it so the same element slides between slots
  const [pos, setPos] = useState(Math.max(0, initialIndex))
  const [width, setWidth] = useState(0)
  const [layout, setLayout] = useState(readLayout)
  const trackRef = useRef<HTMLDivElement>(null)
  const swipeStart = useRef<number | null>(null)
  const justSwiped = useRef(false)
  const stepTimers = useRef<number[]>([])

  useLayoutEffect(() => {
    const track = trackRef.current
    if (!track) return
    const observer = new ResizeObserver(() => {
      setWidth(track.clientWidth)
      setLayout(readLayout())
    })
    observer.observe(track)
    return () => observer.disconnect()
  }, [n])

  useEffect(() => () => stepTimers.current.forEach(clearTimeout), [])

  const move = useCallback((step: number) => {
    stepTimers.current.forEach(clearTimeout)
    stepTimers.current = []
    const dir = Math.sign(step)
    for (let i = 0; i < Math.abs(step); i++) {
      stepTimers.current.push(window.setTimeout(() => setPos((p) => p + dir), i * STEP_MS))
    }
  }, [])

  if (n === 0) return null

  // never show the same item twice at once
  const side = Math.min(layout.side, Math.floor((n - 1) / 2))
  const unit = layout.strip + layout.gap
  const openWidth = Math.max(0, width - 2 * side * unit)
  const height = Math.round((openWidth * 9) / 16)

  const slotX = (k: number) => {
    if (k <= 0) return (side + k) * unit
    return side * unit + openWidth + layout.gap + (k - 1) * unit
  }
  // one buffer panel past each edge, only when there are items left to show there
  const buffer = n > 2 * side + 1 ? 1 : 0
  const offsets = Array.from({ length: 2 * (side + buffer) + 1 }, (_, i) => i - side - buffer)
  const current = items[mod(pos, n)]

  // events from the detail modal (a portal) bubble here through React: ignore them
  const fromInside = (e: { currentTarget: HTMLElement; target: EventTarget }) =>
    e.currentTarget.contains(e.target as Node)

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!fromInside(e)) return
    if (e.key === 'ArrowLeft') {
      e.preventDefault()
      move(-1)
    } else if (e.key === 'ArrowRight') {
      e.preventDefault()
      move(1)
    }
  }
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' && fromInside(e)) swipeStart.current = e.clientX
  }
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (swipeStart.current === null) return
    const dx = e.clientX - swipeStart.current
    swipeStart.current = null
    if (Math.abs(dx) > SWIPE_PX) {
      move(dx < 0 ? 1 : -1)
      justSwiped.current = true // swallow the click that may follow the swipe
      setTimeout(() => (justSwiped.current = false), 0)
    }
  }

  return (
    <section className="intellect-section">
      <h2 className="intellect-section__title">{title}</h2>
      <div
        ref={trackRef}
        className="intellect-panels"
        style={{ height: width ? height : undefined }}
        role="region"
        aria-roledescription="carousel"
        aria-label={`${title}, showing ${current.title}`}
        tabIndex={0}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (swipeStart.current = null)}
        onClickCapture={(e) => {
          if (justSwiped.current) e.stopPropagation()
        }}
      >
        {width > 0 &&
          offsets.map((offset) => {
            const open = offset === 0
            return (
              <CarouselPanel
                key={pos + offset}
                item={items[mod(pos + offset, n)]}
                offset={offset}
                hidden={Math.abs(offset) > side}
                style={{
                  width: open ? openWidth : layout.strip,
                  transform: `translateX(${slotX(offset)}px)`,
                }}
                onSelect={() => move(offset)}
              />
            )
          })}
      </div>
      {n > 1 && (
        <div className="intellect-carousel__dots">
          {items.map((item, i) => {
            const active = i === mod(pos, n)
            // shortest way round the loop to that item
            let delta = mod(i - pos, n)
            if (delta > n / 2) delta -= n
            return (
              <button
                key={item.id}
                type="button"
                className={`intellect-carousel__dot${active ? ' is-active' : ''}`}
                onClick={() => move(delta)}
                aria-label={`Show ${item.title}`}
                aria-current={active ? 'true' : undefined}
              />
            )
          })}
        </div>
      )}
    </section>
  )
}

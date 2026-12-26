// src/pages/public/intellect/components/PinnedScroll.tsx
import { createContext, useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'

/** Order of the rows down the page. */
export type PinOrder = 0 | 1

/** What a PinnedRow hands over so the page can be stopped for it. */
export interface PinnedRowParts {
  stage: HTMLElement
  view: HTMLElement
  track: HTMLElement
  /** Which way the cards travel while scrolling down. */
  direction: 'left' | 'right'
}

interface Pin {
  /** Sideways distance in px = scroll distance during which the page stands still. 0 = no stop. */
  travel: number
  /** How far the content has scrolled past the top of the screen when it stops. */
  start: number
  /** Sideways position of the track that puts the first card in the middle of the screen. */
  from: number
}

interface PinnedScrollValue {
  pinned: readonly boolean[]
  register: (order: PinOrder, parts: PinnedRowParts) => () => void
  /** Scrolls the page to where the given row has travelled `wanted` px. */
  scrollRowTo: (order: PinOrder, wanted: number) => void
  /** How far the row has travelled now. */
  travelled: (order: PinOrder) => number
}

export const PinnedScrollContext = createContext<PinnedScrollValue | null>(null)

const NO_PIN: Pin = { travel: 0, start: 0, from: 0 }
/** Room the fixed header takes. */
const HEADER_SPACE = 90

const topOf = (el: HTMLElement) => el.getBoundingClientRect().top

/**
 * Stops the whole page, everything on screen included, while a PinnedRow slides sideways.
 *
 * The content sits in two nested sticky boxes, one per row. Each box sticks once its row is
 * in the middle of the screen, and the spacer after it is the scroll distance it stays
 * stuck for. The browser does the holding, so nothing trembles; only the sideways movement
 * is drawn here, and it equals how far the box has moved inside its parent.
 *
 * A row starts with its first card in the middle of the screen and lets the page go on only
 * once the last card is there; scrolling up is the same in reverse.
 */
export function PinnedScroll({ children }: { children: ReactNode }) {
  const contentRef = useRef<HTMLDivElement>(null)
  const innerRef = useRef<HTMLDivElement>(null)
  const outerRef = useRef<HTMLDivElement>(null)
  const rows = useRef<Array<PinnedRowParts | undefined>>([])
  const [pins, setPins] = useState<[Pin, Pin]>([NO_PIN, NO_PIN])

  const travelled = useCallback((order: PinOrder) => {
    const [box, parent] = order === 0 ? [contentRef, innerRef] : [innerRef, outerRef]
    return box.current && parent.current ? Math.max(0, topOf(box.current) - topOf(parent.current)) : 0
  }, [])

  const register = useCallback((order: PinOrder, parts: PinnedRowParts) => {
    rows.current[order] = parts
    return () => {
      rows.current[order] = undefined
    }
  }, [])

  useLayoutEffect(() => {
    const content = contentRef.current
    if (!content) return
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const measureRow = (row: PinnedRowParts | undefined): Pin => {
      if (!row || reduceMotion.matches) return NO_PIN
      const screen = document.documentElement.clientHeight
      const height = row.stage.offsetHeight
      const trackWidth = row.track.offsetWidth
      const firstHalf = ((row.track.firstElementChild as HTMLElement | null)?.offsetWidth ?? 0) / 2
      const lastHalf = ((row.track.lastElementChild as HTMLElement | null)?.offsetWidth ?? 0) / 2
      // from the middle of the first card to the middle of the last
      const travel = Math.round(trackWidth - firstHalf - lastHalf)
      if (travel <= 0 || height + HEADER_SPACE > screen) return NO_PIN
      const centred = Math.max(HEADER_SPACE, Math.round((screen - height) / 2))
      const start = Math.round(topOf(row.stage) - topOf(content)) - centred
      // near the page end there may be too little below the row to centre it: stop at the end
      const middle = row.stage.clientWidth / 2
      // travelling right, the first card is at the right-hand end of the track
      const from = Math.round(middle - (row.direction === 'left' ? firstHalf : trackWidth - firstHalf))
      return { travel, start: Math.min(start, content.offsetHeight - screen), from }
    }
    const measure = () => {
      const next: [Pin, Pin] = [measureRow(rows.current[0]), measureRow(rows.current[1])]
      setPins((prev) =>
        prev.every((p, i) => p.travel === next[i].travel && p.start === next[i].start && p.from === next[i].from) ? prev : next
      )
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(content)
    for (const row of rows.current) {
      if (row) [row.stage, row.view, row.track].forEach((el) => observer.observe(el))
    }
    window.addEventListener('resize', measure)
    reduceMotion.addEventListener('change', measure)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', measure)
      reduceMotion.removeEventListener('change', measure)
    }
  }, [])

  useLayoutEffect(() => {
    let frame = 0
    const draw = () => {
      frame = 0
      const moved = [travelled(0), travelled(1)] // read everything before writing
      pins.forEach(({ travel, from }, i) => {
        const row = rows.current[i]
        if (!row) return
        const done = Math.min(travel, moved[i])
        row.track.style.transform = travel
          ? `translate3d(${row.direction === 'left' ? from - done : from + done}px, 0, 0)`
          : ''
      })
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(draw)
    }
    draw()
    window.addEventListener('scroll', schedule, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
    }
  }, [pins, travelled])

  const scrollRowTo = useCallback(
    (order: PinOrder, wanted: number) => {
      if (!outerRef.current) return
      const before = order === 1 ? pins[0].travel : 0
      const top = window.scrollY + topOf(outerRef.current) + before + pins[order].start
      window.scrollTo({ top: top + Math.min(pins[order].travel, Math.max(0, wanted)), behavior: 'instant' })
    },
    [pins]
  )

  const value = useMemo(
    () => ({ pinned: pins.map((p) => p.travel > 0), register, scrollRowTo, travelled }),
    [pins, register, scrollRowTo, travelled]
  )

  const [first, second] = pins
  return (
    <PinnedScrollContext.Provider value={value}>
      <div ref={outerRef} className="intellect-pinned">
        <div
          ref={innerRef}
          style={second.travel ? { position: 'sticky', top: -(second.start + first.travel) } : undefined}
        >
          <div ref={contentRef} style={first.travel ? { position: 'sticky', top: -first.start } : undefined}>
            {children}
          </div>
          <div style={{ height: first.travel }} />
        </div>
        <div style={{ height: second.travel }} />
      </div>
    </PinnedScrollContext.Provider>
  )
}

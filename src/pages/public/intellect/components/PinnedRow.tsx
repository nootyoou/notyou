// src/pages/public/intellect/components/PinnedRow.tsx
import { useContext, useEffect, useLayoutEffect, useRef } from 'react'
import type { FocusEvent, ReactNode } from 'react'
import { PinnedScrollContext } from './PinnedScroll'
import type { PinOrder, PinnedRowParts } from './PinnedScroll'

interface PinnedRowProps {
  title: string
  /** Place among the pinned rows of the page, from the top. */
  order: PinOrder
  direction: PinnedRowParts['direction']
  children: ReactNode
}

/**
 * A row of cards driven by the page scroll: once it is in the middle of the screen the whole
 * page stands still (see PinnedScroll) while the cards slide sideways, from the first card in
 * the middle of the screen to the last. With a single card, a screen that is too short or
 * reduced motion, it is a plain row swiped by hand.
 */
export function PinnedRow({ title, order, direction, children }: PinnedRowProps) {
  const scroll = useContext(PinnedScrollContext)
  const stageRef = useRef<HTMLElement>(null)
  const viewRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const pinned = scroll?.pinned[order] ?? false
  const register = scroll?.register

  useLayoutEffect(() => {
    if (!register || !stageRef.current || !viewRef.current || !trackRef.current) return
    return register(order, { stage: stageRef.current, view: viewRef.current, track: trackRef.current, direction })
  }, [register, order, direction])

  // the hand-swiped version starts at the first card
  useEffect(() => {
    if (!pinned) viewRef.current?.scrollTo({ left: 0 })
  }, [pinned])

  /** Tabbing to a card that is off screen scrolls the page to where that card shows. */
  const handleFocus = (e: FocusEvent<HTMLElement>) => {
    const view = viewRef.current
    const card = (e.target as HTMLElement).closest('article')
    if (!pinned || !scroll || !view || !card || !view.contains(card)) return
    const cardRect = card.getBoundingClientRect()
    if (cardRect.left >= 0 && cardRect.right <= document.documentElement.clientWidth) return
    const viewRect = view.getBoundingClientRect()
    const shift = cardRect.left + cardRect.width / 2 - (viewRect.left + viewRect.width / 2)
    scroll.scrollRowTo(order, scroll.travelled(order) + (direction === 'left' ? shift : -shift))
  }

  return (
    <section ref={stageRef} className={`intellect-pin${pinned ? ' is-pinned' : ''}`} onFocus={handleFocus}>
      <h2 className="intellect-section__title">{title}</h2>
      <div ref={viewRef} className="intellect-pin__window">
        <div ref={trackRef} className={`intellect-pin__track intellect-pin__track--${direction}`}>
          {children}
        </div>
      </div>
    </section>
  )
}

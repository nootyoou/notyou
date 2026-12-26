// src/pages/public/intellect/components/CarouselPanel.tsx
import { useState } from 'react'
import type { ComponentProps, CSSProperties } from 'react'
import { ImageOrInitials } from './ImageOrInitials'
import { IntellectDetailModal } from './IntellectDetailModal'

/** What the detail modal shows for an item (everything except its close handler). */
export type CarouselModalContent = Omit<ComponentProps<typeof IntellectDetailModal>, 'onClose'>

export interface CarouselItem {
  id: string
  title: string
  year?: number | null
  imageUrl: string | null
  initials: string
  modal: CarouselModalContent
}

interface CarouselPanelProps {
  item: CarouselItem
  /** Distance from the centre of the carousel: 0 = the open panel. */
  offset: number
  /** Waiting just outside the visible area (slides in on the next step). */
  hidden: boolean
  /** Position and size, set by the carousel. */
  style: CSSProperties
  onSelect: () => void
}

/**
 * One carousel panel. The open (centre) panel shows only the picture; clicking it opens
 * the detail modal with all the text. A side strip brings its item to the centre.
 */
export function CarouselPanel({ item, offset, hidden, style, onSelect }: CarouselPanelProps) {
  const open = offset === 0
  const [isModalOpen, setIsModalOpen] = useState(false)

  return (
    <article
      className={`intellect-panel${open ? ' is-open' : ''}`}
      data-dist={Math.abs(offset)}
      data-hidden={hidden || undefined}
      aria-hidden={hidden || undefined}
      style={style}
    >
      <ImageOrInitials src={item.imageUrl} alt="" initials={item.initials} className="intellect-panel__img" />
      <div className="intellect-panel__shade" aria-hidden="true" />

      {/* the whole panel is one button: centre → details, side strip → bring to centre */}
      <button
        type="button"
        className="intellect-panel__toggle"
        onClick={open ? () => setIsModalOpen(true) : onSelect}
        aria-label={open ? `View details of ${item.title}` : `Show ${item.title}`}
        aria-haspopup={open ? 'dialog' : undefined}
        tabIndex={hidden ? -1 : 0}
      >
        <span className="intellect-panel__strip-title">{item.title}</span>
        {item.year && <span className="intellect-panel__strip-year">{item.year}</span>}
      </button>

      {isModalOpen && <IntellectDetailModal {...item.modal} onClose={() => setIsModalOpen(false)} />}
    </article>
  )
}

// src/pages/public/passion/components/PassionModal.tsx
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { useModalClose } from '@/hooks/useModalClose'
import { ImageOrInitials } from './ImageOrInitials'
export interface PassionModalData {
  imageUrl: string | null
  title: string
  subtitle?: string
  description?: string
  achievements?: string[]
}
/** Length of the closing animation (passionModalOff in passion.css). */
const CLOSE_MS = 600
/** The text shrinks down to this share of its size before it starts to scroll. */
const MIN_TEXT_SCALE = 0.75
interface PassionModalProps {
  data: PassionModalData
  onClose: () => void
}
export function PassionModal({ data, onClose }: PassionModalProps) {
  const { closing, requestClose } = useModalClose(onClose, CLOSE_MS)
  const cardRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  // shape of the picture (width / height): the card is sized around it in passion.css
  const [ratio, setRatio] = useState(1)
  const readRatio = (img: HTMLImageElement) => {
    if (img.naturalWidth && img.naturalHeight) setRatio(img.naturalWidth / img.naturalHeight)
  }
  // the page has usually loaded the picture already: size the card before the first paint
  useLayoutEffect(() => {
    const img = cardRef.current?.querySelector('img')
    if (img?.complete) readRatio(img)
  }, [data])
  // shrink the text until it fits next to (or below) the picture
  useLayoutEffect(() => {
    const fit = () => {
      const el = contentRef.current
      if (!el) return
      let scale = 1
      el.style.setProperty('--fit', '1')
      while (el.scrollHeight > el.clientHeight + 1 && scale > MIN_TEXT_SCALE) {
        scale = Math.max(MIN_TEXT_SCALE, scale - 0.04)
        el.style.setProperty('--fit', scale.toFixed(2))
      }
    }
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [data, ratio])
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') requestClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [requestClose])
  return createPortal(
    <div className={`passion-modal-overlay${closing ? ' is-closing' : ''}`} onClick={requestClose}>
      <div
        ref={cardRef}
        className="passion-modal-card"
        style={{ '--ratio': ratio } as CSSProperties}
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="passion-modal-close" onClick={requestClose} aria-label="Close">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.6">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
        <div className="passion-modal-card__image">
          <ImageOrInitials src={data.imageUrl} alt={data.title} initials="?" framed={false} onLoad={readRatio} />
        </div>
        <div ref={contentRef} className="passion-modal-card__content">
          <div className="passion-modal-card__heading">
            <h3 className="passion-modal-title">{data.title}</h3>
          </div>
          {data.subtitle && <span className="passion-modal-subtitle">{data.subtitle}</span>}
          {data.description && <p className="passion-modal-desc">{data.description}</p>}
          {data.achievements && data.achievements.length > 0 && (
            <ul className="passion-modal-achievements">
              {data.achievements.map((achievement, index) => (
                <li key={index}>{achievement}</li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>,
    document.body
  )
}
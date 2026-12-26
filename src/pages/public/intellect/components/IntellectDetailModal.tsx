// src/pages/public/intellect/components/IntellectDetailModal.tsx
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ImageOrInitials } from './ImageOrInitials'
import { TypedText, useTypewriter } from './TypedText'
import { stripFraming } from '@/lib/imageFraming'

interface IntellectDetailModalLink {
  label: string
  url: string
}
interface IntellectDetailModalProps {
  title: string
  subtitle?: string
  meta?: string
  imageUrl: string | null
  imageAlt: string
  imageInitials: string
  description?: string
  tags?: string[]
  links?: IntellectDetailModalLink[]
  onClose: () => void
}

const CLOSE_MS = 220
/** Typing starts when the window has opened (intellectModalOpen in intellect.css). */
const OPEN_MS = 850
const TYPE_MAX_MS = 2000
const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'

function useDocumentTheme() {
  const [theme, setTheme] = useState(() => document.documentElement.getAttribute('data-theme'))
  useEffect(() => {
    const observer = new MutationObserver(() => setTheme(document.documentElement.getAttribute('data-theme')))
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => observer.disconnect()
  }, [])
  return theme
}

export function IntellectDetailModal({
  title,
  subtitle,
  meta,
  imageUrl,
  imageAlt,
  imageInitials,
  description,
  tags,
  links,
  onClose,
}: IntellectDetailModalProps) {
  const theme = useDocumentTheme()
  const titleId = useId()
  const dialogRef = useRef<HTMLDivElement>(null)
  const [closing, setClosing] = useState(false)
  const paragraphs = description?.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean) ?? []

  // everything is typed in reading order; `turn` hands each text its place in the queue
  const allText = [title, meta, subtitle, ...(tags ?? []), ...paragraphs, ...(links ?? []).map((l) => l.label)]
  const count = useTypewriter(allText.join('').length, { active: true, delay: OPEN_MS, maxMs: TYPE_MAX_MS })
  let queued = 0
  const turn = (text: string) => {
    const from = queued
    queued += text.length
    return from
  }
  const typed = (text: string) => <TypedText text={text} from={turn(text)} count={count} />
  /** Chips and buttons: the whole shape appears when its turn comes. */
  const waiting = () => (count >= queued ? '' : ' is-waiting')

  const requestClose = useCallback(() => {
    if (closing) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return onClose()
    setClosing(true)
    window.setTimeout(onClose, CLOSE_MS)
  }, [closing, onClose])

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null
    dialogRef.current?.querySelector<HTMLElement>('.intellect-modal__close')?.focus()

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        requestClose()
        return
      }
      // keep Tab focus inside the dialog
      if (event.key !== 'Tab' || !dialogRef.current) return
      const items = Array.from(dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE))
      if (!items.length) return
      const first = items[0]
      const last = items[items.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
      previouslyFocused?.focus?.()
    }
  }, [requestClose])

  return createPortal(
    <div data-theme={theme || undefined}>
      <div
        className={`intellect-page intellect-modal-overlay${closing ? ' is-closing' : ''}`}
        onClick={requestClose}
      >
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          className="intellect-modal"
          onClick={(event) => event.stopPropagation()}
        >
          <button type="button" className="intellect-modal__close" onClick={requestClose} aria-label="Close">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
          <div className="intellect-modal__image-wrap">
            {imageUrl && <img src={stripFraming(imageUrl)} alt="" aria-hidden="true" className="intellect-modal__image-backdrop" />}
            <ImageOrInitials src={imageUrl} alt={imageAlt} initials={imageInitials} className="intellect-modal__image" framed={false} />
            <span className="intellect-modal__image-shade" aria-hidden="true" />
          </div>
          <div className="intellect-modal__body">
            <div className="intellect-modal__heading">
              <h3 id={titleId} className="intellect-modal__title">
                {typed(title)}
              </h3>
              {meta && <span className="intellect-modal__meta">{typed(meta)}</span>}
            </div>
            {subtitle && <p className="intellect-modal__subtitle">{typed(subtitle)}</p>}
            {tags && tags.length > 0 && (
              <div className="intellect-chip-row">
                {tags.map((tag) => (
                  <span key={tag} className={`intellect-chip${waiting()}`}>
                    {typed(tag)}
                  </span>
                ))}
              </div>
            )}
            {paragraphs.length > 0 && (
              <div className="intellect-modal__description">
                {paragraphs.map((p, i) => (
                  <p key={i}>{typed(p)}</p>
                ))}
              </div>
            )}
            {links && links.length > 0 && (
              <div className="intellect-modal__links">
                {links.map((link, i) => (
                  <a
                    key={link.url}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`intellect-modal__btn${i === 0 ? ' intellect-modal__btn--primary' : ''}${waiting()}`}
                  >
                    {typed(link.label)}
                    <span aria-hidden="true">↗</span>
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}

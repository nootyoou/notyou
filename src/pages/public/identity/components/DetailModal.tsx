// src/pages/public/identity/components/DetailModal.tsx
import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { IdentityImage } from './IdentityImage'
import { Frame } from './Frame'
import { SketchFilters } from './SketchFilters'
import { useModalClose } from '@/hooks/useModalClose'
import { stripFraming } from '@/lib/imageFraming'

/** Length of the closing animation ("Modal: drawn and erased" in identity.css). */
const CLOSE_MS = 750

interface DetailModalProps {
  photoSrc?: string | null
  photoAlt: string
  photoInitials: string
  badgeSrc?: string | null
  badgeAlt?: string
  title: string
  subtitle?: string
  metaLines?: string[]
  description?: string | null
  onClose: () => void
}

export function DetailModal({
  photoSrc,
  photoAlt,
  photoInitials,
  badgeSrc,
  badgeAlt,
  title,
  subtitle,
  metaLines = [],
  description,
  onClose,
}: DetailModalProps) {
  const { closing, requestClose } = useModalClose(onClose, CLOSE_MS)

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') requestClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [requestClose])

  // Portal to <body> so the modal escapes the page's stacking contexts and sits above
  // the header, chibi and roman numerals. The wrapper re-supplies the identity theme tokens.
  return createPortal(
    <div className="identity-page identity-modal-root">
    <SketchFilters />
    <div className={`identity-detail-modal${closing ? ' is-closing' : ''}`} onClick={requestClose}>
      <div
        className="museum-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="identity-detail-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="identity-detail-modal__close" onClick={requestClose} aria-label="Close">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="4" y1="4" x2="20" y2="20" />
            <line x1="20" y1="4" x2="4" y2="20" />
          </svg>
        </button>

        {/* the artwork */}
        <div className="museum-modal__art">
          <Frame tier="i" className="museum-modal__art-frame" contentClassName="museum-modal__art-content">
            <IdentityImage src={photoSrc} alt={photoAlt} initials={photoInitials} size="modal" />
          </Frame>
        </div>

        <div className="museum-modal__side">
          {/* the placard */}
          <Frame tier="iv" className="museum-modal__placard" contentClassName="museum-modal__placard-content">
            {badgeSrc && (
              <div className="identity-detail-modal__badge museum-modal__stamp">
                <img src={stripFraming(badgeSrc)} alt={badgeAlt || ''} />
              </div>
            )}
            <h3 id="identity-detail-modal-title" className="museum-modal__title">
              {title}
            </h3>
            {subtitle && <div className="museum-modal__medium">{subtitle}</div>}
            {metaLines.length > 0 && (
              <ul className="museum-modal__meta">
                {metaLines.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            )}
            {description && <p className="museum-modal__desc">{description}</p>}
          </Frame>

        </div>
      </div>
    </div>
    </div>,
    document.body
  )
}

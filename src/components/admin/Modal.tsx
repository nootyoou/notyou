import { useEffect, useRef, type ReactNode } from 'react'
import toast from 'react-hot-toast'

interface ModalProps {
  isOpen: boolean
  title: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
}

export function Modal({ isOpen, title, onClose, children, footer }: ModalProps) {
  useEffect(() => {
    if (!isOpen) return
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [isOpen, onClose])

  // Errors render inside the form, often far above the Save button on a long modal. After a
  // footer click, bring the first error into view so a failed save never looks like a dead button.
  const contentRef = useRef<HTMLDivElement>(null)
  const revealError = useRef(false)
  useEffect(() => {
    if (!isOpen) {
      revealError.current = false
      return
    }
    if (!revealError.current) return
    const error = contentRef.current?.querySelector<HTMLElement>('.modal-error, .field-error')
    if (!error) return
    revealError.current = false
    error.scrollIntoView({ block: 'center' })
    toast.error(`Not saved: ${error.textContent}`, { id: 'modal-save-error' })
  })

  if (!isOpen) return null

  return (
    <div className="modal-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={contentRef} className="modal-content" role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-header">
          <h2>{title}</h2>
          <button className="modal-close" aria-label="Close" onClick={onClose}>
            ×
          </button>
        </div>
        {children}
        {footer && (
          <div className="modal-footer" onClickCapture={() => (revealError.current = true)}>
            {footer}
          </div>
        )}
      </div>
    </div>
  )
}

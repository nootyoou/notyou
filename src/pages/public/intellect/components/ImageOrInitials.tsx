// src/pages/public/intellect/components/ImageOrInitials.tsx
import { useState } from 'react'
import { FramedImg } from '@/components/common/FramedImg'

interface ImageOrInitialsProps {
  src: string | null
  alt: string
  initials: string
  className?: string
  /** false = ignore the admin framing (modals show the whole photo). */
  framed?: boolean
}

export function ImageOrInitials({ src, alt, initials, className, framed = true }: ImageOrInitialsProps) {
  const [failed, setFailed] = useState(false)
  if (!src || failed) {
    return <div className={`intellect-image-fallback ${className ?? ''}`}>{initials}</div>
  }
  return <FramedImg src={src} framed={framed} alt={alt} className={className} onError={() => setFailed(true)} />
}

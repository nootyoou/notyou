// src/pages/public/passion/components/ImageOrInitials.tsx
import { useState } from 'react'
import { FramedImg } from '@/components/common/FramedImg'

interface ImageOrInitialsProps {
  src: string | null
  alt: string
  initials: string
  className?: string
  onLoad?: (img: HTMLImageElement) => void
  /** false = ignore the admin framing (modals, and tiles sized by the image's own shape). */
  framed?: boolean
}
export function ImageOrInitials({ src, alt, initials, className, onLoad, framed = true }: ImageOrInitialsProps) {
  const [failed, setFailed] = useState(false)
  if (!src || failed) {
    return <div className={`passion-image-fallback ${className ?? ''}`}>{initials}</div>
  }
  return (
    <FramedImg
      src={src}
      framed={framed}
      alt={alt}
      className={className}
      onError={() => setFailed(true)}
      onLoad={(e) => onLoad?.(e.currentTarget)}
    />
  )
}

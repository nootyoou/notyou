// src/pages/public/identity/components/IdentityImage.tsx
import { useState } from 'react'
import { FramedImg } from '@/components/common/FramedImg'

interface IdentityImageProps {
  src: string | null | undefined
  alt: string
  initials: string
  size?: 'lg' | 'card' | 'modal'
  className?: string
}

export function IdentityImage({ src, alt, initials, size = 'lg', className = '' }: IdentityImageProps) {
  const [failed, setFailed] = useState(false)
  if (!src || failed) {
    return <div className={`identity-photo-fallback identity-photo-fallback--${size} ${className}`}>{initials}</div>
  }
  return (
    <FramedImg
      src={src}
      // The modal always shows the whole photo; the admin framing is for the hero/cards only.
      framed={size !== 'modal'}
      alt={alt}
      loading="lazy"
      className={`identity-photo identity-photo--${size} ${className}`}
      onError={() => setFailed(true)}
    />
  )
}

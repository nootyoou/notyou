import { useState, type ImgHTMLAttributes } from 'react'
import { getPlaceholder, type ImageSection } from '@/lib/imageUrl'
import { stripFraming } from '@/lib/imageFraming'

interface ImageWithFallbackProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'onError'> {
  src: string | null | undefined
  section: ImageSection
}

/**
 * Never renders empty: falls back to the section's placeholder
 * (black/blue/red — see public/placeholders/) whenever `src` is missing,
 * or the moment it fails to load (broken link, revoked Drive share, etc.).
 */
export function ImageWithFallback({ src, section, alt, ...rest }: ImageWithFallbackProps) {
  const placeholder = getPlaceholder(section)
  // Remember *which* src failed, so pasting a new link retries instead of
  // staying stuck on the placeholder from the previous broken one.
  const [failedSrc, setFailedSrc] = useState<string | null>(null)

  // The framing fragment (#frame=…) isn't part of the image; see lib/imageFraming.ts.
  const cleanSrc = stripFraming(src)
  const resolvedSrc = !cleanSrc || failedSrc === cleanSrc ? placeholder : cleanSrc

  return (
    <img
      src={resolvedSrc}
      alt={alt || ''}
      onError={() => {
        if (cleanSrc && resolvedSrc === cleanSrc) setFailedSrc(cleanSrc)
      }}
      {...rest}
    />
  )
}

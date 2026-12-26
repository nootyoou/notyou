import { Fragment, useEffect, useState, type ReactNode } from 'react'
import '@/styles/photo-crossfade.css'

/** When the faded-out photo is removed. Well past the 0.3s CSS fade, so a slow frame can't cut it short. */
const CLEANUP_MS = 1000

interface PhotoCrossfadeProps {
  src: string | null
  /** Renders one photo. `fadeClass` must end up on its root element. */
  children: (src: string | null, fadeClass: string) => ReactNode
}

/**
 * Crossfades when `src` changes (light/dark photo): the old photo stays on top
 * while it fades out. No animation on first render, or when src stays the same.
 * The parent must be positioned, since the outgoing photo is laid over the new one.
 */
export function PhotoCrossfade({ src, children }: PhotoCrossfadeProps) {
  const [shown, setShown] = useState<{ src: string | null; leaving?: string | null }>({ src })
  // Updated during render, so the new photo never appears for a frame without its fade.
  if (shown.src !== src) setShown({ src, leaving: shown.src })

  const fading = shown.leaving !== undefined

  useEffect(() => {
    if (!fading) return
    const id = window.setTimeout(() => setShown({ src }), CLEANUP_MS)
    return () => window.clearTimeout(id)
  }, [fading, src])

  return (
    <>
      <Fragment key={`photo:${shown.src}`}>{children(shown.src, fading ? 'photo-fade-in' : '')}</Fragment>
      {shown.leaving !== undefined && (
        <Fragment key={`photo:${shown.leaving}`}>{children(shown.leaving, 'photo-fade-out')}</Fragment>
      )}
    </>
  )
}

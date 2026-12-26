import type { CSSProperties } from 'react'

/**
 * Per-image framing (focus point + zoom), set in the admin and used by card thumbnails.
 *
 * It's stored inside the image URL itself, as a fragment:
 *   https://lh3.googleusercontent.com/d/FILE_ID#frame=22,78,1.8
 * Browsers never send the fragment to the server, so the link keeps loading exactly as
 * before (Drive, Cloudinary, anything). Every image column gets framing without a DB
 * migration, and replacing the image drops the old framing automatically.
 *
 * x / y = the focus point as a percentage of the image (0–100, left→right, top→bottom).
 * zoom  = 1 (no zoom, like object-fit: cover) up to MAX_ZOOM.
 *
 * Rendering: object-position and transform-origin are both set to x% y%. That keeps the
 * image's point (x%, y%) pinned at the frame's point (x%, y%) at any zoom, so the focus
 * point never leaves the frame and the frame never shows an empty edge.
 *
 * Modals ignore all of this and show the whole photo (see stripFraming).
 */
export interface ImageFraming {
  x: number
  y: number
  zoom: number
}

export const DEFAULT_FRAMING: ImageFraming = { x: 50, y: 50, zoom: 1 }
export const MIN_ZOOM = 1
export const MAX_ZOOM = 4

const FRAGMENT_KEY = 'frame'

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
const round = (value: number, digits: number) => Number(value.toFixed(digits))

export function clampFraming(framing: ImageFraming): ImageFraming {
  return {
    x: round(clamp(framing.x, 0, 100), 1),
    y: round(clamp(framing.y, 0, 100), 1),
    zoom: round(clamp(framing.zoom, MIN_ZOOM, MAX_ZOOM), 2),
  }
}

export function isDefaultFraming(framing: ImageFraming): boolean {
  return framing.x === 50 && framing.y === 50 && framing.zoom === 1
}

/** Splits a stored URL into the real image URL and its framing (null when none is set). */
export function parseFramedUrl(url: string | null | undefined): { src: string | null; framing: ImageFraming | null } {
  if (!url) return { src: null, framing: null }

  const hashIndex = url.indexOf('#')
  if (hashIndex === -1) return { src: url, framing: null }

  const base = url.slice(0, hashIndex)
  const params = new URLSearchParams(url.slice(hashIndex + 1))
  const raw = params.get(FRAGMENT_KEY)
  if (raw === null) return { src: url, framing: null } // some other fragment, leave it alone

  params.delete(FRAGMENT_KEY)
  const rest = params.toString()
  const src = rest ? `${base}#${rest}` : base

  const [x, y, zoom] = raw.split(',').map(Number)
  if (![x, y, zoom].every(Number.isFinite)) return { src, framing: null }

  const framing = clampFraming({ x, y, zoom })
  return { src, framing: isDefaultFraming(framing) ? null : framing }
}

/** The URL to actually load: framing removed. Use it anywhere framing doesn't apply. */
export function stripFraming(url: string): string
export function stripFraming(url: string | null | undefined): string | null
export function stripFraming(url: string | null | undefined): string | null {
  return parseFramedUrl(url).src
}

/** Returns `url` with `framing` stored in it (or removed, when it's the default). */
export function withFraming(url: string, framing: ImageFraming): string {
  const src = stripFraming(url)
  const clean = clampFraming(framing)
  if (isDefaultFraming(clean)) return src
  return `${src}${src.includes('#') ? '&' : '#'}${FRAGMENT_KEY}=${clean.x},${clean.y},${clean.zoom}`
}

/** Inline style for an <img> filling its frame (the frame must clip: overflow hidden). */
export function framingStyle(framing: ImageFraming): CSSProperties {
  const point = `${framing.x}% ${framing.y}%`
  return {
    objectPosition: point,
    transformOrigin: point,
    // The standalone `scale` property composes with any hover `transform` already on the image.
    scale: framing.zoom === 1 ? undefined : String(framing.zoom),
  }
}

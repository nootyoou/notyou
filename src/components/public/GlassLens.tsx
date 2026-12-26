// src/components/public/GlassLens.tsx
import { useEffect, useId, useRef, useState } from 'react'
import '@/styles/glass-lens.css'

interface GlassLensProps {
  /** Width in px of the curved rim that bends the backdrop. */
  bezel?: number
  /** How far (px) the outermost edge bends it. */
  strength?: number
}

interface LensMap {
  url: string
  width: number
  height: number
}

/** Only Chromium renders SVG filters inside backdrop-filter; the others get the CSS blur. */
const CAN_REFRACT = typeof navigator !== 'undefined' && 'userAgentData' in navigator
const SETTLE_MS = 140
const CACHE_LIMIT = 60
const cache = new Map<string, string>()

/**
 * Displacement map of a rounded slab of glass: flat (no shift) in the middle, and near
 * the edge every pixel points inward along the edge normal, stronger the closer it gets.
 * Red = horizontal shift, green = vertical shift, 128 = none.
 */
function buildMap(width: number, height: number, radius: number, bezel: number): string {
  const key = `${width}x${height}r${radius}b${bezel}`
  const cached = cache.get(key)
  if (cached) return cached

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''
  const image = ctx.createImageData(width, height)
  const halfW = width / 2
  const halfH = height / 2

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const px = x + 0.5 - halfW
      const py = y + 0.5 - halfH
      // signed distance to the rounded rectangle, and its outward normal
      const qx = Math.abs(px) - (halfW - radius)
      const qy = Math.abs(py) - (halfH - radius)
      let nx = 0
      let ny = 0
      let inside: number
      if (qx > 0 && qy > 0) {
        const len = Math.hypot(qx, qy) || 1
        inside = radius - len
        nx = qx / len
        ny = qy / len
      } else if (qx > qy) {
        inside = radius - qx
        nx = 1
      } else {
        inside = radius - qy
        ny = 1
      }
      const t = Math.min(1, Math.max(0, 1 - inside / bezel))
      const bend = 1 - Math.sqrt(1 - t * t) // circular rim profile
      const i = (y * width + x) * 4
      image.data[i] = 128 - Math.sign(px) * nx * bend * 127
      image.data[i + 1] = 128 - Math.sign(py) * ny * bend * 127
      image.data[i + 2] = 128
      image.data[i + 3] = 255
    }
  }
  ctx.putImageData(image, 0, 0)
  const url = canvas.toDataURL()
  if (cache.size >= CACHE_LIMIT) cache.clear()
  cache.set(key, url)
  return url
}

/**
 * Liquid-glass layer: put it as the first child of a positioned, rounded element.
 * It fills the parent, softens what is behind it and refracts it along the rim.
 */
export function GlassLens({ bezel = 26, strength = 44 }: GlassLensProps) {
  const id = `lens-${useId().replace(/:/g, '')}`
  const ref = useRef<HTMLSpanElement>(null)
  const [map, setMap] = useState<LensMap | null>(null)

  useEffect(() => {
    const el = ref.current
    if (!el || !CAN_REFRACT) return
    let timer = 0
    const measure = () => {
      const width = Math.round(el.offsetWidth)
      const height = Math.round(el.offsetHeight)
      if (!width || !height) return
      const shortest = Math.min(width, height) / 2
      const radius = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, shortest)
      setMap({ url: buildMap(width, height, radius, Math.min(bezel, shortest)), width, height })
    }
    // plain blur while the size is changing, lens again once it settles
    const observer = new ResizeObserver(() => {
      setMap((m) => (m && (m.width !== el.offsetWidth || m.height !== el.offsetHeight) ? null : m))
      clearTimeout(timer)
      timer = window.setTimeout(measure, SETTLE_MS)
    })
    observer.observe(el)
    return () => {
      clearTimeout(timer)
      observer.disconnect()
    }
  }, [bezel])

  return (
    <>
      {map && (
        <svg className="glass-lens__defs" width="0" height="0" aria-hidden="true" focusable="false">
          <filter
            id={id}
            x="0"
            y="0"
            width={map.width}
            height={map.height}
            filterUnits="userSpaceOnUse"
            primitiveUnits="userSpaceOnUse"
            colorInterpolationFilters="sRGB"
          >
            <feImage href={map.url} x="0" y="0" width={map.width} height={map.height} preserveAspectRatio="none" result="map" />
            <feDisplacementMap in="SourceGraphic" in2="map" scale={strength * 2} xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </svg>
      )}
      <span
        ref={ref}
        className="glass-lens"
        aria-hidden="true"
        style={
          map
            ? { backdropFilter: `blur(var(--lens-blur, 3px)) url(#${id}) saturate(var(--lens-saturate, 1.6))` }
            : undefined
        }
      />
    </>
  )
}

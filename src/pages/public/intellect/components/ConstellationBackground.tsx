// src/pages/public/intellect/components/ConstellationBackground.tsx
import { useEffect, useRef } from 'react'

interface Node {
  x: number
  y: number
  r: number
}

const LINK_DIST = 160
const LINK_ALPHA = 0.3
const NODE_ALPHA = 0.5
const LINE_WIDTH = 2.4
/** Lines are grouped into this many opacity steps so each step is stroked in one call. */
const ALPHA_STEPS = 16
/** Repulsion passes run once at seed time, so nodes start evenly spread without clumps. */
const RELAX_PASSES = 12

/**
 * Static node network behind the intellect page. Drawn once (no animation loop, no
 * cursor tracking) to keep scrolling cheap; redrawn only on a width change or theme toggle.
 */
export function ConstellationBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    const buckets: number[][] = Array.from({ length: ALPHA_STEPS }, () => [])
    let nodes: Node[] = []
    let w = 0
    let h = 0
    let color = '59, 130, 246'

    const seedNodes = () => {
      const count = Math.min(180, Math.round((w * h) / (w < 640 ? 11000 : 8000)))
      // jittered grid: one node per cell so the field starts evenly spread
      const cols = Math.max(1, Math.round(Math.sqrt((count * w) / h)))
      const rows = Math.max(1, Math.ceil(count / cols))
      const cw = w / cols
      const ch = h / rows
      nodes = []
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          nodes.push({
            x: (c + 0.15 + Math.random() * 0.7) * cw,
            y: (r + 0.15 + Math.random() * 0.7) * ch,
            r: Math.random() * 2 + 1.8,
          })
        }
      }
      // soft repulsion, applied once up front instead of every frame
      const sepDist = Math.min(cw, ch) * 0.8
      for (let pass = 0; pass < RELAX_PASSES; pass++) {
        for (let i = 0; i < nodes.length; i++) {
          const a = nodes[i]
          for (let j = i + 1; j < nodes.length; j++) {
            const b = nodes[j]
            const dx = a.x - b.x
            const dy = a.y - b.y
            const d = Math.sqrt(dx * dx + dy * dy)
            if (d === 0 || d >= sepDist) continue
            const push = ((sepDist - d) / sepDist) * 0.25
            a.x += (dx / d) * push
            a.y += (dy / d) * push
            b.x -= (dx / d) * push
            b.y -= (dy / d) * push
          }
        }
      }
      for (const n of nodes) {
        n.x = Math.min(w, Math.max(0, n.x))
        n.y = Math.min(h, Math.max(0, n.y))
      }
    }

    const strokeBucket = (coords: number[], alpha: number) => {
      if (!coords.length) return
      ctx.strokeStyle = `rgba(${color}, ${alpha})`
      ctx.beginPath()
      for (let k = 0; k < coords.length; k += 4) {
        ctx.moveTo(coords[k], coords[k + 1])
        ctx.lineTo(coords[k + 2], coords[k + 3])
      }
      ctx.stroke()
      coords.length = 0
    }

    const draw = () => {
      ctx.clearRect(0, 0, w, h)
      const linkSq = LINK_DIST * LINK_DIST
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i]
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j]
          const dx = a.x - b.x
          const dy = a.y - b.y
          const dSq = dx * dx + dy * dy
          if (dSq >= linkSq) continue
          const strength = 1 - Math.sqrt(dSq) / LINK_DIST
          const step = Math.min(ALPHA_STEPS - 1, Math.floor(strength * ALPHA_STEPS))
          buckets[step].push(a.x, a.y, b.x, b.y)
        }
      }
      ctx.lineWidth = LINE_WIDTH
      buckets.forEach((coords, step) => strokeBucket(coords, ((step + 0.5) / ALPHA_STEPS) * LINK_ALPHA))

      ctx.fillStyle = `rgba(${color}, ${NODE_ALPHA})`
      ctx.beginPath()
      for (const n of nodes) {
        ctx.moveTo(n.x + n.r, n.y)
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2)
      }
      ctx.fill()
    }

    const readColor = () => {
      const v = getComputedStyle(canvas).getPropertyValue('--it-node-rgb').trim()
      if (v) color = v
    }

    const resize = () => {
      const prevW = w
      const prevH = h
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      w = window.innerWidth
      h = window.innerHeight
      // Mobile browsers fire resize when the address bar slides: ignore height-only changes
      // smaller than that, so the static picture doesn't jump while scrolling.
      if (w === prevW && Math.abs(h - prevH) < 160) {
        h = prevH
        return
      }
      canvas.width = w * dpr
      canvas.height = h * dpr
      canvas.style.width = `${w}px`
      canvas.style.height = `${h}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      seedNodes()
      draw()
    }

    // re-read color and redraw when the theme toggles
    const observer = new MutationObserver(() => {
      readColor()
      draw()
    })
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })

    readColor()
    resize()
    window.addEventListener('resize', resize)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', resize)
    }
  }, [])

  return <canvas ref={canvasRef} className="intellect-constellation" aria-hidden="true" />
}

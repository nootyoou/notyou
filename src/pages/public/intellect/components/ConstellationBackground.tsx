// src/pages/public/intellect/components/ConstellationBackground.tsx
import { useEffect, useRef } from 'react'

interface Node {
  x: number
  y: number
  vx: number
  vy: number
  r: number
}

const LINK_DIST = 160
const MOUSE_DIST = 200
const LINK_ALPHA = 0.3
const MOUSE_ALPHA = 0.45
const NODE_ALPHA = 0.5
const LINE_WIDTH = 2.4
/** Lines are grouped into this many opacity steps so each step is stroked in one call. */
const ALPHA_STEPS = 16

export function ConstellationBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const mouse = { x: -9999, y: -9999 }
    const buckets: number[][] = Array.from({ length: ALPHA_STEPS }, () => [])
    let nodes: Node[] = []
    let w = 0
    let h = 0
    let sepDist = 60
    let raf = 0
    let color = '59, 130, 246'

    const readColor = () => {
      const v = getComputedStyle(canvas).getPropertyValue('--it-node-rgb').trim()
      if (v) color = v
      if (reduceMotion) draw()
    }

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
            vx: (Math.random() - 0.5) * 0.35,
            vy: (Math.random() - 0.5) * 0.35,
            r: Math.random() * 2 + 1.8,
          })
        }
      }
      sepDist = Math.min(cw, ch) * 0.8
    }

    const resize = () => {
      const prevW = w
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      w = window.innerWidth
      h = window.innerHeight
      canvas.width = w * dpr
      canvas.height = h * dpr
      canvas.style.width = `${w}px`
      canvas.style.height = `${h}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      // Mobile browsers fire resize when the address bar slides; only reseed on a real width change.
      if (w !== prevW) seedNodes()
      if (reduceMotion) draw()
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

    const addLine = (ax: number, ay: number, bx: number, by: number, strength: number) => {
      const step = Math.min(ALPHA_STEPS - 1, Math.floor(strength * ALPHA_STEPS))
      buckets[step].push(ax, ay, bx, by)
    }

    const draw = () => {
      ctx.clearRect(0, 0, w, h)
      const linkSq = LINK_DIST * LINK_DIST
      const mouseSq = MOUSE_DIST * MOUSE_DIST

      for (const n of nodes) {
        if (reduceMotion) break
        n.x += n.vx
        n.y += n.vy
        if (n.x < 0) { n.x = 0; n.vx = Math.abs(n.vx) }
        if (n.x > w) { n.x = w; n.vx = -Math.abs(n.vx) }
        if (n.y < 0) { n.y = 0; n.vy = Math.abs(n.vy) }
        if (n.y > h) { n.y = h; n.vy = -Math.abs(n.vy) }
        // gentle pull toward cursor
        const dxm = mouse.x - n.x
        const dym = mouse.y - n.y
        if (dxm * dxm + dym * dym < mouseSq) {
          n.x += dxm * 0.004
          n.y += dym * 0.004
        }
      }

      // links (collected per opacity step, then stroked in batches)
      const mouseLines: number[] = []
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i]
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j]
          const dx = a.x - b.x
          const dy = a.y - b.y
          const dSq = dx * dx + dy * dy
          if (dSq >= linkSq) continue
          const d = Math.sqrt(dSq)
          // soft repulsion keeps nodes from clumping and leaving empty gaps
          if (!reduceMotion && d > 0 && d < sepDist) {
            const push = ((sepDist - d) / sepDist) * 0.25
            const ux = (dx / d) * push
            const uy = (dy / d) * push
            a.x += ux
            a.y += uy
            b.x -= ux
            b.y -= uy
          }
          addLine(a.x, a.y, b.x, b.y, 1 - d / LINK_DIST)
        }
        const dxm = mouse.x - a.x
        const dym = mouse.y - a.y
        const dmSq = dxm * dxm + dym * dym
        if (dmSq < mouseSq) mouseLines.push(a.x, a.y, 1 - Math.sqrt(dmSq) / MOUSE_DIST)
      }

      ctx.lineWidth = LINE_WIDTH
      buckets.forEach((coords, step) => strokeBucket(coords, ((step + 0.5) / ALPHA_STEPS) * LINK_ALPHA))
      for (let k = 0; k < mouseLines.length; k += 3) {
        addLine(mouseLines[k], mouseLines[k + 1], mouse.x, mouse.y, mouseLines[k + 2])
      }
      buckets.forEach((coords, step) => strokeBucket(coords, ((step + 0.5) / ALPHA_STEPS) * MOUSE_ALPHA))

      // nodes in a single fill
      ctx.fillStyle = `rgba(${color}, ${NODE_ALPHA})`
      ctx.beginPath()
      for (const n of nodes) {
        ctx.moveTo(n.x + n.r, n.y)
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2)
      }
      ctx.fill()
    }

    // cap at ~60 fps so 120/144 Hz screens don't do double work
    let lastFrame = 0
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop)
      if (t - lastFrame < 15) return
      lastFrame = t
      draw()
    }

    const onMove = (e: PointerEvent) => {
      mouse.x = e.clientX
      mouse.y = e.clientY
      if (reduceMotion) draw()
    }
    const onLeave = () => {
      mouse.x = -9999
      mouse.y = -9999
    }
    const onVisibility = () => {
      cancelAnimationFrame(raf)
      if (!document.hidden && !reduceMotion) raf = requestAnimationFrame(loop)
    }
    // re-read color when theme toggles
    const observer = new MutationObserver(readColor)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })

    resize()
    readColor()
    draw()
    if (!reduceMotion) raf = requestAnimationFrame(loop)
    window.addEventListener('resize', resize)
    window.addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('pointerleave', onLeave)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      cancelAnimationFrame(raf)
      observer.disconnect()
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerleave', onLeave)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  return <canvas ref={canvasRef} className="intellect-constellation" aria-hidden="true" />
}

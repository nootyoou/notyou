// src/pages/public/intellect/components/GeometricBackground.tsx
import { useEffect, useMemo, useRef } from 'react'

type ShapeKind = 'orbit' | 'triangle' | 'square' | 'pentagon'
type Vec3 = [number, number, number]

interface ShapeSpec {
  kind: ShapeKind
  speedX: number
  speedY: number
  tilt: number
  opacity: number
}

interface Model {
  vertices: Vec3[]
  edges: [number, number][]
}

interface LayerRefs {
  front: SVGPathElement | null
  tube: SVGPathElement | null
  back: SVGPathElement | null
}

const SHAPE_KINDS: ShapeKind[] = ['orbit', 'triangle', 'square', 'pentagon']
const BOOST_PER_SCROLL_PX = 0.9
const MAX_VELOCITY = 1400
const DECAY_PER_SECOND = 0.06
const DEG = Math.PI / 180
/** Radius 1 in viewBox units: perspective enlarges a unit sphere by 3/√8, which then spans 0–100. */
const UNIT = (50 * Math.sqrt(8)) / 3

/** outer shell + smaller inner core that counter-rotates */
const LAYERS = [
  { key: 'outer', scale: 1, speed: 1, offset: 0, className: undefined },
  { key: 'inner', scale: 0.5, speed: -1.6, offset: 1, className: 'intellect-shape__layer--inner' },
] as const

function randomBetween(min: number, max: number) {
  return Math.random() * (max - min) + min
}

function pick<T>(list: readonly T[]): T {
  return list[Math.floor(Math.random() * list.length)]
}

function generateShape(): ShapeSpec {
  const dir = Math.random() < 0.5 ? -1 : 1
  return {
    kind: pick(SHAPE_KINDS),
    speedX: dir * randomBetween(8, 18),
    speedY: dir * randomBetween(14, 26),
    tilt: randomBetween(-25, 25) * DEG,
    opacity: randomBetween(0.75, 0.9),
  }
}

/* ---------- 3D models (unit space, radius ≈ 1) ---------- */

function cube(): Model {
  const s = 0.62
  const vertices: Vec3[] = []
  for (const x of [-s, s]) for (const y of [-s, s]) for (const z of [-s, s]) vertices.push([x, y, z])
  const edges: [number, number][] = []
  for (let i = 0; i < 8; i++)
    for (let j = i + 1; j < 8; j++) {
      const diff = vertices[i].filter((v, k) => v !== vertices[j][k]).length
      if (diff === 1) edges.push([i, j])
    }
  return { vertices, edges }
}

function tetrahedron(): Model {
  const s = 0.78
  const vertices: Vec3[] = [
    [s, s, s],
    [s, -s, -s],
    [-s, s, -s],
    [-s, -s, s],
  ]
  const edges: [number, number][] = [
    [0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3],
  ]
  return { vertices, edges }
}

function pentagonalPrism(): Model {
  const r = 0.85
  const h = 0.5
  const vertices: Vec3[] = []
  for (const y of [-h, h])
    for (let i = 0; i < 5; i++) {
      const a = (Math.PI * 2 * i) / 5 - Math.PI / 2
      vertices.push([r * Math.cos(a), y, r * Math.sin(a)])
    }
  const edges: [number, number][] = []
  for (let i = 0; i < 5; i++) {
    edges.push([i, (i + 1) % 5], [i + 5, ((i + 1) % 5) + 5], [i, i + 5])
  }
  return { vertices, edges }
}

function orbit(): Model {
  // three tilted rings, like an atom
  const seg = 36
  const r = 0.85
  const vertices: Vec3[] = []
  const edges: [number, number][] = []
  const tilts = [0, 60, -60]
  tilts.forEach((t) => {
    const base = vertices.length
    const ct = Math.cos(t * DEG)
    const st = Math.sin(t * DEG)
    for (let i = 0; i < seg; i++) {
      const a = (Math.PI * 2 * i) / seg
      const x = r * Math.cos(a)
      const z = r * Math.sin(a)
      // rotate ring around Z axis by t
      vertices.push([x * ct, x * st, z])
      edges.push([base + i, base + ((i + 1) % seg)])
    }
  })
  return { vertices, edges }
}

function createModel(kind: ShapeKind): Model {
  if (kind === 'square') return cube()
  if (kind === 'triangle') return tetrahedron()
  if (kind === 'pentagon') return pentagonalPrism()
  return orbit()
}

/** Every model is scaled to radius 1, so each one fills the size set in the CSS. */
function buildModel(kind: ShapeKind): Model {
  const model = createModel(kind)
  const radius = Math.max(...model.vertices.map((v) => Math.hypot(...v)))
  return { ...model, vertices: model.vertices.map(([x, y, z]): Vec3 => [x / radius, y / radius, z / radius]) }
}

/** Rotation (Y → X → Z-tilt) with trig precomputed once per frame per layer. */
interface Rotation {
  cy: number
  sy: number
  cx: number
  sx: number
  ct: number
  st: number
  scale: number
}

function makeRotation(ax: number, ay: number, tilt: number, scale: number): Rotation {
  return {
    cy: Math.cos(ay),
    sy: Math.sin(ay),
    cx: Math.cos(ax),
    sx: Math.sin(ax),
    ct: Math.cos(tilt),
    st: Math.sin(tilt),
    scale,
  }
}

/** Projects a vertex into the 0–100 SVG viewBox; writes into `out` to avoid allocations. */
function project([x0, y0, z0]: Vec3, r: Rotation, out: Vec3) {
  const x1 = x0 * r.cy + z0 * r.sy
  const z1 = -x0 * r.sy + z0 * r.cy
  const y2 = y0 * r.cx - z1 * r.sx
  const z2 = y0 * r.sx + z1 * r.cx
  const x3 = x1 * r.ct - y2 * r.st
  const y3 = x1 * r.st + y2 * r.ct
  const p = (3 / (3 + z2)) * UNIT * r.scale
  out[0] = 50 + x3 * p
  out[1] = 50 + y3 * p
  out[2] = z2
}

export function GeometricBackground() {
  const shape = useMemo(generateShape, [])
  const model = useMemo(() => buildModel(shape.kind), [shape])
  const refs = useRef<LayerRefs[]>(LAYERS.map(() => ({ front: null, tube: null, back: null })))

  useEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const pts: Vec3[] = model.vertices.map(() => [0, 0, 0])
    const angle = { x: randomBetween(0, 6.28), y: randomBetween(0, 6.28) }
    let velocity = 0
    let lastScrollY = window.scrollY
    let frame = 0

    const onScroll = () => {
      const currentY = window.scrollY
      velocity = Math.min(MAX_VELOCITY, velocity + Math.abs(currentY - lastScrollY) * BOOST_PER_SCROLL_PX)
      lastScrollY = currentY
    }

    const render = () => {
      LAYERS.forEach((layer, li) => {
        const rot = makeRotation(
          angle.x * layer.speed + layer.offset * 0.7,
          angle.y * layer.speed + layer.offset * 1.1,
          shape.tilt,
          layer.scale
        )
        model.vertices.forEach((v, i) => project(v, rot, pts[i]))

        let front = ''
        let back = ''
        for (const [a, b] of model.edges) {
          const pa = pts[a]
          const pb = pts[b]
          const seg = `M${pa[0].toFixed(2)} ${pa[1].toFixed(2)}L${pb[0].toFixed(2)} ${pb[1].toFixed(2)}`
          if (pa[2] + pb[2] > 0.1) back += seg
          else front += seg
        }
        const r = refs.current[li]
        r.front?.setAttribute('d', front)
        r.tube?.setAttribute('d', front)
        r.back?.setAttribute('d', back)
      })
    }

    let lastTime = performance.now()
    const tick = (time: number) => {
      frame = requestAnimationFrame(tick)
      if (time - lastTime < 15) return // ~60 fps cap
      const dt = Math.min(48, time - lastTime) / 1000
      lastTime = time
      velocity *= Math.pow(DECAY_PER_SECOND, dt)
      if (velocity < 0.5) velocity = 0
      const boost = (1 + velocity / 60) * DEG * dt
      angle.x += shape.speedX * boost
      angle.y += shape.speedY * boost
      render()
    }

    render()
    if (reduceMotion) return
    window.addEventListener('scroll', onScroll, { passive: true })
    frame = requestAnimationFrame(tick)
    return () => {
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(frame)
    }
  }, [shape, model])

  return (
    <div className="intellect-shapes" aria-hidden="true">
      <div className="intellect-shape">
        <svg viewBox="0 0 100 100" className="intellect-shape__svg" style={{ opacity: shape.opacity }}>
          <defs>
            <linearGradient id="intellect-shape-stroke" gradientUnits="userSpaceOnUse" x1="10" y1="5" x2="90" y2="95">
              <stop offset="0" className="intellect-shape__stop-a" />
              <stop offset="0.5" className="intellect-shape__stop-b" />
              <stop offset="1" className="intellect-shape__stop-c" />
            </linearGradient>
          </defs>
          {LAYERS.map((layer, li) => (
            <g key={layer.key} className={layer.className}>
              <path
                className="intellect-shape__edge intellect-shape__edge--back"
                ref={(n) => {
                  refs.current[li].back = n
                }}
              />
              <path
                className="intellect-shape__edge intellect-shape__edge--tube"
                ref={(n) => {
                  refs.current[li].tube = n
                }}
              />
              <path
                className="intellect-shape__edge"
                ref={(n) => {
                  refs.current[li].front = n
                }}
              />
            </g>
          ))}
        </svg>
      </div>
    </div>
  )
}

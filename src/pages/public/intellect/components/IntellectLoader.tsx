// src/pages/public/intellect/components/IntellectLoader.tsx
import { useEffect, useRef } from 'react'

interface IntellectLoaderProps {
  /** 0–100 */
  progress: number
  /** The box has reached its smallest size (progress 100). */
  onDone: () => void
}

/** Shortest time from full screen to smallest, so the box also shrinks visibly when all is cached. */
const MIN_MS = 1100
/** Size at 100%, as a share of the screen. The hero opens from exactly this box (intellect.css). */
const END_SCALE = 0.1

/** Loading box: fills the screen at 0% and shrinks to a tenth of it at 100%. */
export function IntellectLoader({ progress, onDone }: IntellectLoaderProps) {
  const boxRef = useRef<HTMLDivElement>(null)
  const target = useRef(0)
  const done = useRef(onDone)
  useEffect(() => {
    target.current = Math.min(1, Math.max(0, progress / 100))
    done.current = onDone
  })

  useEffect(() => {
    let shown = 0
    let last = performance.now()
    let frame = 0
    const tick = (now: number) => {
      // a long frame (the page mounting) must not turn into a jump
      const elapsed = Math.min(50, Math.max(0, now - last))
      last = now
      shown = Math.min(target.current, shown + elapsed / MIN_MS)
      if (boxRef.current) boxRef.current.style.transform = `scale(${1 - (1 - END_SCALE) * shown})`
      if (shown >= 1) done.current()
      else frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [])

  return (
    <div
      ref={boxRef}
      className="intellect-loader"
      role="progressbar"
      aria-label="Loading"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(progress)}
    />
  )
}

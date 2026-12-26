// src/pages/public/intellect/components/TypedText.tsx
import { useEffect, useState } from 'react'

interface TypewriterOptions {
  /** Typing starts once this is true. */
  active: boolean
  /** Wait before the first letter, in ms. */
  delay?: number
  /** Long texts are typed faster so that all of it takes no longer than this, in ms. */
  maxMs: number
}

const MS_PER_LETTER = 34

/** Number of letters typed so far, out of `total`; -1 before the start. */
export function useTypewriter(total: number, { active, delay = 0, maxMs }: TypewriterOptions): number {
  const [count, setCount] = useState(-1)

  useEffect(() => {
    if (!active) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setCount(total)
      return
    }
    const perLetter = Math.min(MS_PER_LETTER, maxMs / Math.max(1, total))
    const start = performance.now() + delay
    let frame = 0
    const tick = (now: number) => {
      const typed = now < start ? -1 : Math.min(total, Math.floor((now - start) / perLetter))
      setCount(typed)
      if (typed < total) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [active, delay, maxMs, total])

  return count
}

interface TypedTextProps {
  text: string
  /** Letters typed before this text gets its turn. */
  from: number
  /** Result of useTypewriter. */
  count: number
}

/** Text being typed. The rest is already there, unseen, so nothing moves while typing. */
export function TypedText({ text, from, count }: TypedTextProps) {
  const typed = Math.min(text.length, Math.max(0, count - from))
  if (typed === text.length) return <>{text}</>
  return (
    <>
      {text.slice(0, typed)}
      {count >= from && <span className="intellect-caret" aria-hidden="true" />}
      <span className="intellect-untyped">{text.slice(typed)}</span>
    </>
  )
}

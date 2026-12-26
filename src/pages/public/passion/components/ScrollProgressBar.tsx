// src/pages/public/passion/components/ScrollProgressBar.tsx
import { useEffect, useState } from 'react'
import type { RefObject } from 'react'
export function ScrollProgressBar({ targetRef }: { targetRef: RefObject<HTMLElement> }) {
  const [ratio, setRatio] = useState(0)
  const [loops, setLoops] = useState(false)
  useEffect(() => {
    const el = targetRef.current
    if (!el) return
    const update = () => {
      const period = Number(el.dataset.loopPeriod)
      setLoops(period > 0)
      if (period > 0) {
        setRatio((((el.scrollLeft - period) % period) + period) % period / period)
        return
      }
      const max = el.scrollWidth - el.clientWidth
      setRatio(max > 0 ? el.scrollLeft / max : 0)
    }
    update()
    el.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      el.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [targetRef])
  return (
    <div className="passion-scroll-progress">
      {loops ? (
        // The second thumb enters on the left while the first leaves on the right.
        <>
          <div className="passion-scroll-progress__thumb" style={{ left: `${ratio * 100}%` }} />
          <div className="passion-scroll-progress__thumb" style={{ left: `${(ratio - 1) * 100}%` }} />
        </>
      ) : (
        <div
          className="passion-scroll-progress__thumb"
          style={{ left: `${ratio * 100}%`, transform: `translate(${-ratio * 100}%, -50%)` }}
        />
      )}
    </div>
  )
}
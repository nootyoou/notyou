// src/pages/public/passion/hooks/useInfiniteScroll.ts
import { useLayoutEffect, useEffect, useState } from 'react'
import type { RefObject } from 'react'

const mod = (v: number, p: number) => ((v % p) + p) % p

/** Turns a manually-scrolled horizontal container into an endless loop.
 *
 *  The component renders its items `copies` times back-to-back and puts
 *  `data-loop-mark` on the first element of every copy. The distance between
 *  the first two marks is one period; whenever scrollLeft leaves the
 *  [period, 2·period) window it is shifted by exactly one period, which is
 *  invisible because every copy is identical.
 *
 *  Several rows of different lengths can share one scroller: mark each with
 *  `data-loop-row`. They're then each offset with a transform so every row
 *  loops on its own period while scrolling together.
 *
 *  `copies` grows automatically so a single copy narrower than the viewport
 *  still loops without gaps. The current period is exposed on the element as
 *  `data-loop-period` for the progress bar. */
export function useInfiniteScroll(ref: RefObject<HTMLElement>, resetKey: unknown) {
  const [copies, setCopies] = useState(3)

  useEffect(() => {
    setCopies(3)
  }, [resetKey])

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return

    const rowEls = Array.from(el.querySelectorAll<HTMLElement>('[data-loop-row]'))
    const rows: HTMLElement[] = rowEls.length > 0 ? rowEls : [el]
    const translated = rowEls.length > 0

    let periods: number[] = []
    let staggers: number[] = []
    let anchor = 0 // native wrap period
    let virtual = 0 // unbounded logical scroll offset
    let lastScroll = 0

    const measure = () => {
      periods = rows.map((row) => {
        const marks = row.querySelectorAll<HTMLElement>('[data-loop-mark]')
        if (marks.length < 2) return 0
        return marks[1].offsetLeft - marks[0].offsetLeft
      })
      // Rows marked data-loop-stagger shift by half an average tile of the
      // previous row, so vertical joints alternate like brickwork.
      staggers = rows.map((row, i) => {
        if (i === 0 || !row.hasAttribute('data-loop-stagger')) return 0
        const prev = rows[i - 1]
        const count = prev.querySelectorAll('[data-loop-mark]').length
        const p = periods[i - 1]
        const perCopy = count > 0 ? prev.children.length / count : 0
        return perCopy > 0 && p > 0 ? p / perCopy / 2 : 0
      })
      const valid = periods.filter((p) => p > 0)
      if (valid.length === 0) {
        anchor = 0
        return
      }
      const minP = Math.min(...valid)
      const needed = Math.max(3, 2 + Math.ceil(el.clientWidth / minP))
      if (needed > copies) {
        setCopies(needed)
        return
      }
      anchor = Math.max(...valid)
      el.dataset.loopPeriod = String(anchor)
    }

    const apply = () => {
      if (!translated) return
      const s = el.scrollLeft
      rows.forEach((row, i) => {
        const p = periods[i]
        if (!p) return
        const effective = p + mod(virtual + staggers[i], p)
        row.style.transform = `translateX(${s - effective}px)`
      })
    }

    const onScroll = () => {
      if (anchor <= 0) return
      const s = el.scrollLeft
      virtual += s - lastScroll
      let next = s
      if (next < anchor) next += anchor
      else if (next >= anchor * 2) next -= anchor
      if (next !== s) {
        el.scrollLeft = next
      }
      lastScroll = el.scrollLeft
      apply()
    }

    const init = () => {
      measure()
      if (anchor <= 0) return
      const offset = mod(virtual, anchor)
      el.scrollLeft = anchor + offset
      lastScroll = el.scrollLeft
      apply()
    }

    init()
    const ro = new ResizeObserver(() => {
      const prevAnchor = anchor
      measure()
      if (anchor > 0 && anchor !== prevAnchor) init()
    })
    rows.forEach((r) => ro.observe(r))
    ro.observe(el)
    el.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      ro.disconnect()
      el.removeEventListener('scroll', onScroll)
      rows.forEach((r) => {
        if (translated) r.style.transform = ''
      })
      delete el.dataset.loopPeriod
    }
  }, [ref, copies, resetKey])

  return copies
}

// src/pages/public/intellect/sections/ProjectsSection.tsx
import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { GlassLens } from '@/components/public/GlassLens'
import { ProjectCard } from '../components/ProjectCard'
import type { ProjectWithTech } from '@/types'

interface ProjectsSectionProps {
  projects: ProjectWithTech[]
}

/** closed → opening (button slides down) → open (cards fade in) → closing → closed */
type Phase = 'closed' | 'opening' | 'open' | 'closing'

/** Rows shown before "More projects" is pressed. */
const COLLAPSED_ROWS = 2
const SLIDE_MS = 750
const SLIDE_EASING = 'cubic-bezier(0.65, 0, 0.35, 1)'
const FADE_MS = 500
const FADE_STAGGER_MS = 130
const FADE_OUT_MS = 220

/** The project's year, or the year it was added when none is set. */
const yearOf = (p: ProjectWithTech) => p.year ?? new Date(p.created_at).getFullYear()

/** Featured first, then newest. */
function compareProjects(a: ProjectWithTech, b: ProjectWithTech) {
  return (
    Number(b.is_featured) - Number(a.is_featured) ||
    yearOf(b) - yearOf(a) ||
    Date.parse(b.created_at) - Date.parse(a.created_at) ||
    a.position - b.position
  )
}

export function ProjectsSection({ projects }: ProjectsSectionProps) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const gridRef = useRef<HTMLDivElement>(null)
  const toggleRef = useRef<HTMLButtonElement>(null)
  const [columns, setColumns] = useState(3)
  const [phase, setPhase] = useState<Phase>('closed')
  const sorted = useMemo(() => [...projects].sort(compareProjects), [projects])
  const limit = columns * COLLAPSED_ROWS

  // the CSS decides how many columns fit; read it back to know what two rows hold
  useLayoutEffect(() => {
    const grid = gridRef.current
    if (!grid) return
    const measure = () => setColumns(getComputedStyle(grid).gridTemplateColumns.split(' ').length)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(grid)
    return () => observer.disconnect()
  }, [projects.length])

  useLayoutEffect(() => {
    const wrap = wrapRef.current
    const grid = gridRef.current
    const toggle = toggleRef.current
    if (!wrap || !grid || !toggle || phase === 'closed') return
    const extras = (Array.from(grid.children) as HTMLElement[]).slice(limit)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || extras.length === 0) {
      if (phase === 'opening') setPhase('open')
      if (phase === 'closing') setPhase('closed')
      return
    }

    const full = grid.offsetHeight
    const gap = parseFloat(getComputedStyle(grid).rowGap) || 0
    const short = extras[0].getBoundingClientRect().top - grid.getBoundingClientRect().top - gap
    const slide = (from: number, to: number, delay: number) =>
      wrap.animate([{ height: `${from}px` }, { height: `${to}px` }], {
        duration: SLIDE_MS,
        delay,
        easing: SLIDE_EASING,
        fill: 'both',
      })
    const animations: Animation[] = []
    let frame = 0

    if (phase === 'opening') {
      const down = slide(short, full, 0)
      down.onfinish = () => setPhase('open')
      animations.push(down)
    } else if (phase === 'open') {
      extras.forEach((card, i) => {
        const timing = { duration: FADE_MS, delay: i * FADE_STAGGER_MS, easing: 'ease-out', fill: 'backwards' } as const
        animations.push(card.animate([{ transform: 'translateY(18px)', boxShadow: 'none' }, {}], timing))
        // faded per layer: opacity on the card itself would switch its glass off meanwhile
        for (const layer of Array.from(card.children)) animations.push(layer.animate([{ opacity: 0 }, {}], timing))
      })
    } else {
      for (const card of extras) {
        const timing = { duration: FADE_OUT_MS, easing: 'ease-in', fill: 'forwards' } as const
        animations.push(card.animate([{}, { boxShadow: 'none' }], timing))
        for (const layer of Array.from(card.children)) animations.push(layer.animate([{}, { opacity: 0 }], timing))
      }
      const up = slide(full, short, FADE_OUT_MS)
      up.onfinish = () => setPhase('closed')
      animations.push(up)
      // the page gets shorter above the button: scroll along so it stays under the cursor
      const anchor = toggle.getBoundingClientRect().top
      const follow = () => {
        window.scrollBy({ top: toggle.getBoundingClientRect().top - anchor, behavior: 'instant' })
        frame = requestAnimationFrame(follow)
      }
      frame = requestAnimationFrame(follow)
    }
    return () => {
      cancelAnimationFrame(frame)
      animations.forEach((a) => a.cancel())
    }
  }, [phase, limit])

  if (projects.length === 0) return null
  const hiddenCount = Math.max(0, sorted.length - limit)
  const visible = phase === 'closed' ? sorted.slice(0, limit) : sorted
  const showsLess = phase === 'open' || phase === 'closing'

  const handleToggle = () => {
    if (phase === 'closed') setPhase('opening')
    else if (phase === 'open') setPhase('closing')
  }

  return (
    <section className="intellect-section">
      <h2 className="intellect-section__title">Projects</h2>
      <div ref={wrapRef} id="intellect-projects" className="intellect-projects">
        <div ref={gridRef} className="intellect-project-grid">
          {visible.map((project, i) => (
            <ProjectCard key={project.id} project={project} concealed={phase === 'opening' && i >= limit} />
          ))}
        </div>
      </div>
      {hiddenCount > 0 && (
        <button
          ref={toggleRef}
          type="button"
          className="intellect-glass intellect-more"
          onClick={handleToggle}
          aria-expanded={phase !== 'closed'}
          aria-controls="intellect-projects"
        >
          <GlassLens />
          {showsLess ? 'Less projects' : `More ${hiddenCount} ${hiddenCount === 1 ? 'project' : 'projects'}`}
          <svg className={`intellect-more__chevron${showsLess ? ' is-up' : ''}`} viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 9l6 6 6-6" />
          </svg>
        </button>
      )}
    </section>
  )
}

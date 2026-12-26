// src/pages/public/intellect/sections/HeroSection.tsx
import { useLayoutEffect, useRef } from 'react'
import { getPersonInitials } from '@/lib/initials'
import { useTheme } from '@/contexts/ThemeContext'
import { pickThemedImage } from '@/lib/themedImage'
import { ImageOrInitials } from '../components/ImageOrInitials'
import type { PageContent } from '@/types'

/** Scroll distance (as a share of the viewport height) over which the hero shrinks.
 *  Keep in sync with `--hero-dist` in intellect.css. */
const HERO_SCROLL_RATIO = 0.7

interface HeroSectionProps {
  content: PageContent | null
  name: string
}

/**
 * Hero that starts full-screen and shrinks into the page as you scroll down
 * (and grows back when you scroll to the top). Progress 0 → 1 is written to the
 * `--hero-p` CSS variable; the CSS does all the sizing, React never re-renders.
 */
export function HeroSection({ content, name }: HeroSectionProps) {
  const { theme } = useTheme()
  const photoUrl = pickThemedImage(theme, content?.image_url, content?.image_url_dark)
  const stageRef = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    // modern browsers animate the hero in pure CSS (scroll-driven animation); no JS needed
    if (CSS.supports('animation-timeline: scroll()')) return
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0

    const target = () => {
      if (reduceMotion.matches) return 1
      const distance = window.innerHeight * HERO_SCROLL_RATIO
      const scrolled = -stage.getBoundingClientRect().top
      return Math.min(1, Math.max(0, scrolled / distance))
    }
    const draw = (progress: number) => {
      stage.style.setProperty('--hero-p', progress.toFixed(4))
      stage.dataset.state = progress >= 1 ? 'docked' : 'expanding'
    }
    // follows the scroll position 1:1, at most once per frame
    const tick = () => {
      frame = 0
      draw(target())
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(tick)
    }

    draw(target())
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    reduceMotion.addEventListener('change', schedule)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      reduceMotion.removeEventListener('change', schedule)
    }
  }, [])

  return (
    <section ref={stageRef} className="intellect-hero" data-state="expanding">
      <div className="intellect-hero__sticky">
        <div className="intellect-glass intellect-glass--neutral intellect-hero__panel">
          <ImageOrInitials
            key={photoUrl}
            src={photoUrl}
            alt={name}
            initials={getPersonInitials(name)}
            className="intellect-hero__img"
          />
          <div className="intellect-hero__shade" aria-hidden="true" />
          <div className="intellect-hero__text">
            <h1 className="intellect-hero__greeting">{content?.greeting_text || 'Intellect'}</h1>
            {content?.subtitle_text && <p className="intellect-hero__subtitle">{content.subtitle_text}</p>}
            {content?.quote_text && <p className="intellect-hero__quote">{content.quote_text}</p>}
          </div>
        </div>
      </div>
    </section>
  )
}

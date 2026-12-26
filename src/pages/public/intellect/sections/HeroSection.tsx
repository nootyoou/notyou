// src/pages/public/intellect/sections/HeroSection.tsx
import { useLayoutEffect, useRef } from 'react'
import { getPersonInitials } from '@/lib/initials'
import { useTheme } from '@/contexts/ThemeContext'
import { PhotoCrossfade } from '@/components/common/PhotoCrossfade'
import { pickThemedImage } from '@/lib/themedImage'
import { ImageOrInitials } from '../components/ImageOrInitials'
import { TypedText, useTypewriter } from '../components/TypedText'
import type { PageContent } from '@/types'

/** Scroll distance (as a share of the viewport height) over which the hero shrinks.
 *  Keep in sync with `--hero-dist` in intellect.css. */
const HERO_SCROLL_RATIO = 0.7

/** Opening of the page: closed = the size of the finished loading box, then opening to full screen. */
export type HeroIntro = 'closed' | 'opening' | 'open'

const OPEN_MS = 1300
const OPEN_EASE = 'cubic-bezier(0.76, 0, 0.24, 1)'
const PHOTO_ZOOM = 1.7
const TYPE_MAX_MS = 2600

interface HeroSectionProps {
  intro: HeroIntro
  onOpened: () => void
  content: PageContent | null
  name: string
}

/** Greeting, subtitle and quote, typed one after the other. */
function HeroText({ content, active }: { content: PageContent | null; active: boolean }) {
  const greeting = content?.greeting_text || 'Intellect'
  const subtitle = content?.subtitle_text ?? ''
  const quote = content?.quote_text ?? ''
  const count = useTypewriter(greeting.length + subtitle.length + quote.length, { active, maxMs: TYPE_MAX_MS })
  return (
    <div className="intellect-hero__text">
      <h1 className="intellect-hero__greeting">
        <TypedText text={greeting} from={0} count={count} />
      </h1>
      {subtitle && (
        <p className="intellect-hero__subtitle">
          <TypedText text={subtitle} from={greeting.length} count={count} />
        </p>
      )}
      {quote && (
        <p className="intellect-hero__quote">
          <TypedText text={quote} from={greeting.length + subtitle.length} count={count} />
        </p>
      )}
    </div>
  )
}

/**
 * Hero that starts full-screen and shrinks into the page as you scroll down
 * (and grows back when you scroll to the top). Progress 0 → 1 is written to the
 * `--hero-p` CSS variable; the CSS does all the sizing, React never re-renders.
 * Before that, `intro` opens it out of the loading box while the photo zooms out.
 */
export function HeroSection({ content, name, intro, onOpened }: HeroSectionProps) {
  const { theme } = useTheme()
  const photoUrl = pickThemedImage(theme, content?.image_url, content?.image_url_dark)
  const stageRef = useRef<HTMLElement>(null)
  const windowRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const coverRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const view = windowRef.current
    if (intro !== 'opening' || !view || !panelRef.current || !coverRef.current) return
    const timing: KeyframeAnimationOptions = { duration: OPEN_MS, easing: OPEN_EASE, fill: 'both' }
    // the starting window is the CSS of the closed state
    const opening = view.animate({ clipPath: [getComputedStyle(view).clipPath, 'inset(0px)'] }, timing)
    const running = [
      opening,
      panelRef.current.animate({ scale: [PHOTO_ZOOM, 1] }, timing),
      coverRef.current.animate({ opacity: [1, 0] }, { duration: OPEN_MS * 0.45, easing: 'ease-in-out', fill: 'both' }),
    ]
    opening.onfinish = onOpened
    return () => running.forEach((animation) => animation.cancel())
  }, [intro, onOpened])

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
      <div ref={windowRef} className={`intellect-hero__sticky${intro === 'open' ? '' : ' is-closed'}`}>
        <div ref={panelRef} className="intellect-hero__panel">
          <PhotoCrossfade src={photoUrl}>
            {(src, fadeClass) => (
              <ImageOrInitials
                src={src}
                alt={name}
                initials={getPersonInitials(name)}
                className={`intellect-hero__img ${fadeClass}`}
              />
            )}
          </PhotoCrossfade>
          <div className="intellect-hero__shade" aria-hidden="true" />
          <HeroText content={content} active={intro === 'open'} />
        </div>
        {intro !== 'open' && <div ref={coverRef} className="intellect-hero__cover" aria-hidden="true" />}
      </div>
    </section>
  )
}

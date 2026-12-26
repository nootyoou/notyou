// src/pages/public/identity/IdentityPage.tsx
import { useEffect, useMemo, useRef, useState } from 'react'
import { Header } from '@/components/public/Header'
import { HeroSection, EducationSection, ExperienceSection, LanguagesSection, FooterSection } from './sections'
import { useIdentitySections } from './hooks/useIdentityData'
import { usePublicData } from '@/contexts/PublicDataContext'
import { useTheme } from '@/contexts/ThemeContext'
import { ChibiIdentity, CHIBI_IMAGE_URLS } from './components/ChibiIdentity'
import { GalleryBackground } from './components/GalleryBackground'
import { IdentityLoader } from './components/IdentityLoader'
import { SketchFilters } from './components/SketchFilters'
import { usePageReady } from '@/hooks/usePageReady'
import './identity.css'

const CHIBI_FOOTER_OFFSET = 0
const BANNER_DURATION_MS = 10000
/** Entrance: the header and everything in front, then the frames behind. Matches "Entrance" in identity.css. */
const FRONT_MS = 4300
const FRAMES_MS = 2600
const SKETCH_MS = 1300

export default function IdentityPage() {
  const { education, experience, languages, loading } = useIdentitySections()
  const { profile } = usePublicData()
  const { theme } = useTheme()
  const scrollerRef = useRef<HTMLDivElement>(null)
  const [showBanner, setShowBanner] = useState(true)
  const [sketching, setSketching] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches)

  const imageUrls = useMemo(
    () => [profile?.photo_url, profile?.photo_url_dark, ...CHIBI_IMAGE_URLS].filter((u): u is string => Boolean(u)),
    [profile?.photo_url, profile?.photo_url_dark]
  )
  const { ready, progress } = usePageReady({ dataLoading: loading, imageUrls })

  useEffect(() => {
    document.title = profile?.name ? `${profile.name} — Identity` : 'Identity'
  }, [profile?.name])

  useEffect(() => {
    document.body.classList.add('identity-hscroll-lock')
    return () => document.body.classList.remove('identity-hscroll-lock')
  }, [])

  useEffect(() => {
    if (!ready || !sketching) return
    const id = window.setTimeout(() => setSketching(false), FRONT_MS + FRAMES_MS + SKETCH_MS)
    return () => window.clearTimeout(id)
  }, [ready, sketching])

  useEffect(() => {
    if (!ready) return
    const id = window.setTimeout(() => setShowBanner(false), BANNER_DURATION_MS)
    return () => window.clearTimeout(id)
  }, [ready])

  useEffect(() => {
    const el = scrollerRef.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return
      e.preventDefault()
      el.scrollLeft += e.deltaY
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [ready])

  if (!ready) {
    return (
      <div className="identity-page identity-page--hscroll">
        <div className="identity-loader">
          <IdentityLoader progress={progress} />
        </div>
      </div>
    )
  }

  return (
    <div className={`identity-page identity-page--hscroll${sketching ? ' is-sketching' : ''}`}>
      {sketching && <SketchFilters />}
      <Header pageType="identity" />
      <div className="identity-banner-slot">
        {showBanner && (
          <div className="identity-banner">
            <span className="identity-banner__text">
              &lt;&lt;&lt; swipe horizontally, don't stop, don't touch it &gt;&gt;&gt;
            </span>
          </div>
        )}
      </div>
      <GalleryBackground scrollerRef={scrollerRef} entranceDelay={FRONT_MS} entranceMs={FRAMES_MS} />
      <div className="identity-main">
        <div ref={scrollerRef} className="identity-scroller">
          <div className="identity-panel identity-panel--fixed">
            <HeroSection />
          </div>
          <div className="identity-panel">
            <EducationSection items={education} loading={loading} />
          </div>
          <div className="identity-panel">
            <ExperienceSection items={experience} loading={loading} />
          </div>
          <div className="identity-panel identity-panel--fixed">
            <LanguagesSection items={languages} loading={loading} />
          </div>
          <div className="identity-panel identity-panel--fixed">
            <FooterSection />
          </div>
        </div>
      </div>
      <ChibiIdentity scrollerRef={scrollerRef} dark={theme === 'dark'} footerHeight={CHIBI_FOOTER_OFFSET} />
    </div>
  )
}
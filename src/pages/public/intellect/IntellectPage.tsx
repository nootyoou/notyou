// src/pages/public/intellect/IntellectPage.tsx
import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react'
import { Header } from '@/components/public/Header'
import { Footer } from '@/components/public/Footer'
import { GeometricBackground } from './components/GeometricBackground'
import { PinnedScroll } from './components/PinnedScroll'
import { IntellectLoader } from './components/IntellectLoader'
import {
  HeroSection,
  ProjectsSection,
  SkillsSection,
  CertificationsSection,
  AcademicProjectsSection,
} from './sections'
import type { HeroIntro } from './sections/HeroSection'
import { useIntellectData } from './hooks/useIntellectData'
import { usePublicData } from '@/contexts/PublicDataContext'
import { usePageReady } from '@/hooks/usePageReady'
import { collectImageUrls } from '@/lib/preloadImages'
import './intellect.css'

export default function IntellectPage() {
  const { pageContent, projects, skills, certifications, academicProjects, loading } = useIntellectData()
  const { profile } = usePublicData()

  const imageUrls = useMemo(
    () =>
      [
        // both theme variants, so switching theme doesn't flash
        pageContent?.image_url,
        pageContent?.image_url_dark,
        ...collectImageUrls([projects, skills, certifications, academicProjects]),
      ].filter(
        (u): u is string => Boolean(u)
      ),
    [pageContent, projects, skills, certifications, academicProjects]
  )
  const { ready, progress } = usePageReady({ dataLoading: loading, imageUrls })

  // loading box shrinks → hero opens out of it → header slides in and the hero text is typed
  const [intro, setIntro] = useState<HeroIntro>('closed')
  const handleLoaded = useCallback(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    setIntro(reduceMotion ? 'open' : 'opening')
  }, [])
  const handleOpened = useCallback(() => setIntro('open'), [])
  const isLoading = intro === 'closed'

  // the opening only works from the top of the page
  useLayoutEffect(() => {
    const previous = history.scrollRestoration
    history.scrollRestoration = 'manual'
    window.scrollTo(0, 0)
    return () => {
      history.scrollRestoration = previous
    }
  }, [])
  useLayoutEffect(() => {
    if (!isLoading) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [isLoading])

  useEffect(() => {
    document.title = profile?.name ? `${profile.name} — Intellect` : 'Intellect'
  }, [profile?.name])

  return (
    <div className="intellect-page">
      <div className="intellect-backdrop" aria-hidden="true" />
      <GeometricBackground />
      <div className="intellect-grain" aria-hidden="true" />
      {isLoading && <IntellectLoader progress={ready ? 100 : Math.min(progress, 99)} onDone={handleLoaded} />}
      {intro === 'open' && <Header pageType="intellect" />}
      {/* mounted while the box is still shrinking, so the opening itself runs smoothly */}
      {(ready || !isLoading) && (
        <>
          {/* outside <main> so it can span the full screen before it shrinks into the column */}
          <HeroSection content={pageContent} name={profile?.name || ''} intro={intro} onOpened={handleOpened} />
          <PinnedScroll>
            <main className="intellect-main">
              <ProjectsSection projects={projects} />
              <SkillsSection skills={skills} />
              <CertificationsSection certifications={certifications} />
              <AcademicProjectsSection projects={academicProjects} />
            </main>
            <Footer pageType="intellect" />
          </PinnedScroll>
        </>
      )}
    </div>
  )
}
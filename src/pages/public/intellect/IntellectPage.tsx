// src/pages/public/intellect/IntellectPage.tsx
import { useEffect, useMemo } from 'react'
import { Header } from '@/components/public/Header'
import { Footer } from '@/components/public/Footer'
import { GeometricBackground } from './components/GeometricBackground'
import { ConstellationBackground } from './components/ConstellationBackground'
import { IntellectLoader } from './components/IntellectLoader'
import {
  HeroSection,
  ProjectsSection,
  SkillsSection,
  CertificationsSection,
  AcademicProjectsSection,
} from './sections'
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

  useEffect(() => {
    document.title = profile?.name ? `${profile.name} — Intellect` : 'Intellect'
  }, [profile?.name])

  if (!ready) {
    return (
      <div className="intellect-page">
        <Header pageType="intellect" />
        <div className="intellect-loader">
          <IntellectLoader progress={progress} />
        </div>
      </div>
    )
  }

  return (
    <div className="intellect-page">
      {/* Liquid Glass refraction filter (used by backdrop-filter on Chromium) */}
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
        <filter id="intellect-liquid-glass" x="0%" y="0%" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.008 0.008" numOctaves="2" seed="7" result="noise" />
          <feGaussianBlur in="noise" stdDeviation="2" result="softNoise" />
          <feDisplacementMap in="SourceGraphic" in2="softNoise" scale="38" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>
      <ConstellationBackground />
      <GeometricBackground />
      <div className="intellect-grain" aria-hidden="true" />
      <Header pageType="intellect" />
      {/* outside <main> so it can span the full screen before it shrinks into the column */}
      <HeroSection content={pageContent} name={profile?.name || ''} />
      <main className="intellect-main">
        <ProjectsSection projects={projects} />
        <SkillsSection skills={skills} />
        <CertificationsSection certifications={certifications} />
        <AcademicProjectsSection projects={academicProjects} />
      </main>
      <Footer pageType="intellect" />
    </div>
  )
}
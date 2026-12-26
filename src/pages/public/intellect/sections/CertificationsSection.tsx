// src/pages/public/intellect/sections/CertificationsSection.tsx
import { getOrgInitials } from '@/lib/initials'
import { ExpandingCarousel } from '../components/ExpandingCarousel'
import type { CarouselItem } from '../components/CarouselPanel'
import type { Certification } from '@/types'

interface CertificationsSectionProps {
  certifications: Certification[]
}

/** Certifications as an infinite expanding carousel; click the centre one for details. */
export function CertificationsSection({ certifications }: CertificationsSectionProps) {
  if (certifications.length === 0) return null
  const items: CarouselItem[] = certifications.map((c) => {
    const initials = getOrgInitials(c.issuer)
    return {
      id: c.id,
      title: c.title,
      year: c.year,
      imageUrl: c.image_url,
      initials,
      modal: {
        title: c.title,
        subtitle: c.issuer,
        meta: c.year ? String(c.year) : undefined,
        imageUrl: c.image_url,
        imageAlt: c.title,
        imageInitials: initials,
        description: c.skills || undefined,
        links: c.certification_url ? [{ label: 'View credential', url: c.certification_url }] : [],
      },
    }
  })
  return <ExpandingCarousel title="Certifications" items={items} />
}

// src/pages/public/intellect/sections/CertificationsSection.tsx
import { CertificationCard } from '../components/CertificationCard'
import { PinnedRow } from '../components/PinnedRow'
import type { Certification } from '@/types'

interface CertificationsSectionProps {
  certifications: Certification[]
}

/** Certificates as framed diplomas that travel right to left while scrolling down. */
export function CertificationsSection({ certifications }: CertificationsSectionProps) {
  if (certifications.length === 0) return null
  return (
    <PinnedRow title="Certifications" order={0} direction="left">
      {certifications.map((certification) => (
        <CertificationCard key={certification.id} certification={certification} />
      ))}
    </PinnedRow>
  )
}

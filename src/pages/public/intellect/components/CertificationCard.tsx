// src/pages/public/intellect/components/CertificationCard.tsx
import { useState } from 'react'
import { GlassLens } from '@/components/public/GlassLens'
import { getOrgInitials } from '@/lib/initials'
import { ImageOrInitials } from './ImageOrInitials'
import { IntellectDetailModal } from './IntellectDetailModal'
import type { Certification } from '@/types'

interface CertificationCardProps {
  certification: Certification
}

/** A certificate in a glass frame; click it for the details. */
export function CertificationCard({ certification }: CertificationCardProps) {
  const [isModalOpen, setIsModalOpen] = useState(false)
  const { title, issuer, year, image_url, certification_url, skills } = certification
  // short names (IBM, Oracle) fit in the seal as they are
  const initials = issuer.length <= 6 ? issuer : getOrgInitials(issuer)

  return (
    <article className="intellect-cert">
      <div className="intellect-glass intellect-cert__frame">
        <GlassLens />
        <div className="intellect-cert__picture">
          <ImageOrInitials src={image_url} alt="" initials={initials} className="intellect-cert__img" />
        </div>
        <div className="intellect-cert__plate">
          <h3 className="intellect-cert__title">
            {/* stretched over the whole frame in the CSS */}
            <button type="button" className="intellect-cert__open" onClick={() => setIsModalOpen(true)} aria-haspopup="dialog">
              {title}
            </button>
          </h3>
          <p className="intellect-cert__issuer">{[issuer, year].filter(Boolean).join(' · ')}</p>
        </div>
      </div>
      {isModalOpen && (
        <IntellectDetailModal
          title={title}
          subtitle={issuer}
          meta={year ? String(year) : undefined}
          imageUrl={image_url}
          imageAlt={title}
          imageInitials={initials}
          imageIsDocument
          description={skills || undefined}
          links={certification_url ? [{ label: 'View credential', url: certification_url }] : []}
          onClose={() => setIsModalOpen(false)}
        />
      )}
    </article>
  )
}

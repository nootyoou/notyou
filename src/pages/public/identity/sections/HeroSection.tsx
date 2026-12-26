// src/pages/public/identity/sections/HeroSection.tsx
import { Link } from 'react-router-dom'
import { usePublicData } from '@/contexts/PublicDataContext'
import { useTheme } from '@/contexts/ThemeContext'
import { PhotoCrossfade } from '@/components/common/PhotoCrossfade'
import { pickThemedImage } from '@/lib/themedImage'
import { IdentityImage } from '../components/IdentityImage'
import { Frame } from '../components/Frame'
import { getPersonInitials } from '@/lib/initials'
import { downloadFile, getFileExtension } from '@/lib/downloadFile'

export function HeroSection() {
  const { profile, loading } = usePublicData()
  const { theme } = useTheme()

  if (loading) {
    return (
      <section className="identity-hero" aria-busy="true">
        <div className="identity-hero__photo-skeleton" />
      </section>
    )
  }

  const name = profile?.name || ''
  const photoUrl = pickThemedImage(theme, profile?.photo_url, profile?.photo_url_dark)

  const handlePhotoDownload = () => {
    if (!photoUrl) return
    const extension = getFileExtension(photoUrl)
    const safeName = (name || 'profile').trim().toLowerCase().replace(/\s+/g, '-')
    downloadFile(photoUrl, `${safeName}-photo.${extension}`)
  }

  return (
    <section className="identity-hero">
      <div
        className="identity-hero__photo-ring"
        role="button"
        tabIndex={0}
        aria-label="Download profile photo"
        onClick={handlePhotoDownload}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            handlePhotoDownload()
          }
        }}
      >
        <Frame tier="i" round>
          <PhotoCrossfade src={photoUrl}>
            {(src, fadeClass) => (
              <IdentityImage
                src={src}
                alt={`${name} profile photo`}
                initials={getPersonInitials(name || '?')}
                size="lg"
                className={fadeClass}
              />
            )}
          </PhotoCrossfade>
        </Frame>
      </div>
      <div className="identity-hero__content">
        <h1 className="identity-hero__name">{name}</h1>
        {profile?.full_description && <p className="identity-hero__description">{profile.full_description}</p>}
        <div className="identity-hero__buttons">
          <Link to="/intellect" className="identity-button">
            <span className="identity-button__face">Intellect →</span>
          </Link>
          <Link to="/passion" className="identity-button">
            <span className="identity-button__face">Passion →</span>
          </Link>
        </div>
      </div>
    </section>
  )
}
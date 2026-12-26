// src/pages/public/passion/sections/HeroSection.tsx
import { useEffect, useState } from 'react'
import { getPersonInitials } from '@/lib/initials'
import { useTheme } from '@/contexts/ThemeContext'
import { PhotoCrossfade } from '@/components/common/PhotoCrossfade'
import { pickThemedImage } from '@/lib/themedImage'
import { DeviceLines } from '../components/DeviceLines'
import { ImageOrInitials } from '../components/ImageOrInitials'
import { useWanderRotation } from '../hooks/useWanderRotation'
import type { PageContent } from '@/types'

export interface HeroMenuItem {
  id: string
  label: string
  onSelect: () => void
}

interface HeroSectionProps {
  content: PageContent | null
  name: string
  menuItems: HeroMenuItem[]
  /** The device is still being drawn line by line. */
  drawing: boolean
}

export function HeroSection({ content, name, menuItems, drawing }: HeroSectionProps) {
  const { theme } = useTheme()
  const photoUrl = pickThemedImage(theme, content?.image_url, content?.image_url_dark)
  const rotation = useWanderRotation()
  const [selected, setSelected] = useState(0)

  // Game-style keyboard control: up/down moves the cursor, Enter confirms.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (menuItems.length === 0) return
      const target = e.target as HTMLElement | null
      if (target && ['INPUT', 'TEXTAREA'].includes(target.tagName)) return
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setSelected((i) => (i + 1) % menuItems.length)
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setSelected((i) => (i - 1 + menuItems.length) % menuItems.length)
      } else if (e.key === 'Enter' && target?.tagName !== 'BUTTON') {
        e.preventDefault()
        menuItems[selected]?.onSelect()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menuItems, selected])

  return (
    <div className="passion-hero-center">
      <div className="passion-scatterable passion-device-wrap">
        <div className="passion-device" style={{ transform: `rotate(${rotation}deg)` }}>
          <div className="passion-device__body">
            {drawing && <DeviceLines part="body" />}
            <span className="passion-device__camera" aria-hidden="true" />
            <div className="passion-device__screen">
              {drawing && <DeviceLines part="screen" />}
              <PhotoCrossfade src={photoUrl}>
                {(src, fadeClass) => (
                  <ImageOrInitials
                    src={src}
                    alt={name}
                    initials={getPersonInitials(name)}
                    className={`passion-hero__img ${fadeClass}`}
                  />
                )}
              </PhotoCrossfade>
              <div className="passion-menu">
                <header className="passion-menu__title">
                  <h1 className="passion-hero__greeting">{content?.greeting_text || 'Passion'}</h1>
                  {content?.subtitle_text && <p className="passion-hero__subtitle">{content.subtitle_text}</p>}
                </header>

                <nav className="passion-menu__list" aria-label="Main menu">
                  {menuItems.map((item, i) => (
                    <button
                      key={item.id}
                      type="button"
                      className={`passion-menu__item ${i === selected ? 'passion-menu__item--active' : ''}`}
                      onMouseEnter={() => setSelected(i)}
                      onFocus={() => setSelected(i)}
                      onClick={item.onSelect}
                    >
                      <span className="passion-menu__cursor" aria-hidden="true">
                        ▶
                      </span>
                      {item.label}
                    </button>
                  ))}
                </nav>

                <footer className="passion-menu__footer">
                  {content?.quote_text && <p className="passion-hero__quote">{content.quote_text}</p>}
                </footer>
              </div>
            </div>
            <span className="passion-device__home" aria-hidden="true" />
          </div>
          <div className="passion-device__neck" aria-hidden="true" />
          {/* Block shadow for the tilted keyboard. A plain CSS drop-shadow(6px 6px) runs parallel to the
              deck's ~45° right edge and disappears there, so the shadow is extruded right AND down,
              then tinted once (no darker seams from stacking semi-transparent shadows). */}
          <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
            {[
              { id: 'passion-deck-shadow', d: 6, color: 'var(--p-shadow-tint)' },
              { id: 'passion-deck-shadow-hover', d: 8, color: 'var(--p-shadow-tint-strong)' },
            ].map(({ id, d, color }) => (
              <filter key={id} id={id} x="-20%" y="-20%" width="140%" height="160%" colorInterpolationFilters="sRGB">
                <feOffset in="SourceAlpha" dx={d} dy={0} result="r" />
                <feOffset in="SourceAlpha" dx={0} dy={d} result="b" />
                <feOffset in="SourceAlpha" dx={d} dy={d} result="rb" />
                <feMerge result="extrude">
                  <feMergeNode in="r" />
                  <feMergeNode in="b" />
                  <feMergeNode in="rb" />
                </feMerge>
                <feComponentTransfer in="extrude" result="solid">
                  <feFuncA type="discrete" tableValues="0 1 1 1" />
                </feComponentTransfer>
                <feFlood style={{ floodColor: color }} result="tint" />
                <feComposite in="tint" in2="solid" operator="in" result="shadow" />
                <feMerge>
                  <feMergeNode in="shadow" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            ))}
          </svg>
          <div className="passion-device__deck" aria-hidden="true">
            <div className="passion-device__base">
              {drawing && (
                <>
                  <DeviceLines part="base" />
                  <DeviceLines part="keys" />
                  <DeviceLines part="trackpad" />
                </>
              )}
              <div className="passion-device__front">{drawing && <DeviceLines part="front" />}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

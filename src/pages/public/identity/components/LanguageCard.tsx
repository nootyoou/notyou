// src/pages/public/identity/components/LanguageCard.tsx
import { Frame } from './Frame'
import type { Language } from '@/types'

export function LanguageCard({ item }: { item: Language }) {
  return (
    <Frame tier="iii" contentClassName="identity-language-card">
      <div className="identity-language-card__name">{item.name}</div>
      <div className="identity-language-card__divider" />
      <div className="identity-language-card__level">{item.level}</div>
    </Frame>
  )
}
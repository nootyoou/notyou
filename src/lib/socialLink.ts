// src/lib/socialLink.ts
import type { SocialLink } from '@/types/header-footer.types'

/** Indonesian local number (08…) to international digits (628…). */
function toInternational(value: string): string {
  return value.replace(/\D/g, '').replace(/^0/, '62')
}

/** Address to open. The admin may store a full URL, or just a phone number or LINE ID. */
export function socialHref(social: SocialLink): string {
  const platform = social.platform.toLowerCase()
  const value = social.url.trim()
  if (/^[a-z]+:/i.test(value)) return value
  const isPhone = /^\+?[\d\s-]+$/.test(value)
  if (platform === 'whatsapp' && isPhone) return `https://wa.me/${toInternational(value)}`
  if (platform === 'telegram') {
    return `https://t.me/${isPhone ? `+${toInternational(value)}` : value.replace(/^@/, '')}`
  }
  if (platform === 'idline') return `https://line.me/ti/p/~${encodeURIComponent(value)}`
  return `https://${value}`
}

const NAMES: Record<string, string> = {
  instagram: 'Instagram',
  linkedin: 'LinkedIn',
  github: 'GitHub',
  telegram: 'Telegram',
  whatsapp: 'WhatsApp',
  idline: 'LINE',
}

export function socialName(social: SocialLink): string {
  return NAMES[social.platform.toLowerCase()] ?? social.platform
}

// src/lib/monthDate.ts
// Month-precision dates stored as display text in the DB (e.g. "Nov 2024", "Present").

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const FULL = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december']

export const PRESENT = 'Present'

export function isPresent(text: string | null | undefined) {
  return /^(present|now|current|sekarang)$/i.test((text || '').trim())
}

/** Stored text → "YYYY-MM" for <input type="month">, or '' if it can't be read. */
export function toMonthValue(text: string | null | undefined): string {
  const t = (text || '').trim()
  if (!t || isPresent(t)) return ''
  let m = t.match(/^(\d{4})-(\d{1,2})/) // 2024-11
  if (m) return `${m[1]}-${m[2].padStart(2, '0')}`
  m = t.match(/^(\d{1,2})\/(\d{4})$/) // 11/2024
  if (m) return `${m[2]}-${m[1].padStart(2, '0')}`
  m = t.match(/^([A-Za-z]+)\.?\s+(\d{4})$/) // Nov 2024 / November 2024
  if (m) {
    const name = m[1].toLowerCase()
    const idx = FULL.findIndex((f) => f.startsWith(name.slice(0, 3)))
    if (idx >= 0) return `${m[2]}-${String(idx + 1).padStart(2, '0')}`
  }
  return ''
}

/** "YYYY-MM" → "Nov 2024" */
export function fromMonthValue(value: string): string {
  const m = value.match(/^(\d{4})-(\d{2})$/)
  if (!m) return ''
  return `${MONTHS[Number(m[2]) - 1]} ${m[1]}`
}

function monthIndex(text: string | null | undefined, now = new Date()): number | null {
  if (isPresent(text)) return now.getFullYear() * 12 + now.getMonth()
  const v = toMonthValue(text)
  if (!v) return null
  const [y, mo] = v.split('-').map(Number)
  return y * 12 + (mo - 1)
}

/** Inclusive month count → "1 year 3 months". Empty end counts as present. */
export function computeDuration(start: string | null | undefined, end: string | null | undefined): string {
  const a = monthIndex(start)
  const b = monthIndex(end && end.trim() ? end : PRESENT)
  if (a === null || b === null || b < a) return ''
  const total = b - a + 1
  const y = Math.floor(total / 12)
  const mo = total % 12
  const parts: string[] = []
  if (y) parts.push(`${y} year${y > 1 ? 's' : ''}`)
  if (mo) parts.push(`${mo} month${mo > 1 ? 's' : ''}`)
  return parts.join(' ')
}

/** "01/2025 - Present" style period used by leadership. */
export function computePeriod(start: string | null | undefined, end: string | null | undefined): string {
  const s = toMonthValue(start)
  if (!s) return ''
  const fmt = (v: string) => `${v.slice(5, 7)}/${v.slice(0, 4)}`
  const e = isPresent(end) || !(end || '').trim() ? PRESENT : toMonthValue(end)
  if (!e) return ''
  return `${fmt(s)} - ${e === PRESENT ? PRESENT : fmt(e)}`
}

/** Year dropdown options, newest first. */
export function yearOptions(from = 1980, ahead = 6) {
  const to = new Date().getFullYear() + ahead
  const out: { value: string; label: string }[] = []
  for (let y = to; y >= from; y--) out.push({ value: String(y), label: String(y) })
  return out
}

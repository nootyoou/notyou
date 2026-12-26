export type ImageSection = 'identity' | 'intellect' | 'passion'

/** Matches the 3 files the user places in public/placeholders/. */
export const PLACEHOLDER_BY_SECTION: Record<ImageSection, string> = {
  identity: '/placeholders/black_placeholder.webp',
  intellect: '/placeholders/blue_placeholder.webp',
  passion: '/placeholders/red_placeholder.webp',
}

export function getPlaceholder(section: ImageSection): string {
  return PLACEHOLDER_BY_SECTION[section]
}

/**
 * Google Drive "share" links (…/file/d/FILE_ID/view, …?id=FILE_ID, …/open?id=FILE_ID)
 * point at an HTML viewer page, not the raw image — an <img> tag can't render them
 * directly. This rewrites them to Google's image CDN (lh3.googleusercontent.com/d/ID).
 *
 * Don't use `drive.google.com/uc?export=view&id=…`: it redirects to
 * drive.usercontent.google.com, which sends `Cross-Origin-Resource-Policy: same-site`,
 * so browsers block it inside an <img> on any non-Google site
 * (ERR_BLOCKED_BY_RESPONSE.NotSameSite). Old saved links in that format are
 * converted too, since this function is safe to run on any URL.
 *
 * Requires the file to be shared as "Anyone with the link". lh3 also answers 429
 * when the Referer is http://localhost, which is why index.html sets
 * <meta name="referrer" content="no-referrer">.
 */
export function normalizeImageUrl(input: string): string {
  const trimmed = input.trim()

  if (!/drive\.(usercontent\.)?google\.com|docs\.google\.com/.test(trimmed)) return trimmed

  const patterns = [
    /\/file\/d\/([a-zA-Z0-9_-]+)/, // .../file/d/FILE_ID/view
    /[?&]id=([a-zA-Z0-9_-]+)/, // open?id=, uc?id=, uc?export=view&id=, download?id=
  ]

  for (const pattern of patterns) {
    const match = trimmed.match(pattern)
    if (match) return `https://lh3.googleusercontent.com/d/${match[1]}`
  }

  return trimmed
}

export function isLikelyUrl(value: string): boolean {
  return /^https?:\/\/\S+$/i.test(value.trim())
}

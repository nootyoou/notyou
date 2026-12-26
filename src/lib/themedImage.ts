// src/lib/themedImage.ts
/**
 * Picks the photo for the active theme. When only one of the two is set,
 * that one is used in both modes.
 */
export function pickThemedImage(
  theme: 'light' | 'dark',
  lightUrl: string | null | undefined,
  darkUrl: string | null | undefined
): string | null {
  return (theme === 'dark' ? darkUrl || lightUrl : lightUrl || darkUrl) || null
}

// src/pages/public/passion/hooks/usePassionIntro.ts
import { useEffect, useState } from 'react'

/** draw = the device is drawn line by line, boot = its screen flickers on, done = normal page. */
export type PassionIntro = 'draw' | 'boot' | 'done'

/** Keep in step with the delays in DeviceLines.tsx (draw) and passion.css (boot). */
const DRAW_LAPTOP_MS = 2900
const DRAW_HANDHELD_MS = 1950
const BOOT_MS = 3100

/** Entrance of the page, played once per visit, starting when loading has finished. */
export function usePassionIntro(ready: boolean): PassionIntro {
  const [stage, setStage] = useState<PassionIntro>(() =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'done' : 'draw'
  )

  useEffect(() => {
    if (!ready || stage === 'done') return
    const laptop = window.matchMedia('(min-width: 1025px)').matches
    const wait = stage === 'boot' ? BOOT_MS : laptop ? DRAW_LAPTOP_MS : DRAW_HANDHELD_MS
    const timer = window.setTimeout(() => setStage(stage === 'draw' ? 'boot' : 'done'), wait)
    return () => window.clearTimeout(timer)
  }, [ready, stage])

  return stage
}

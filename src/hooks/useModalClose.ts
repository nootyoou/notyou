// src/hooks/useModalClose.ts
import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Keeps a modal mounted while its closing animation plays, then calls `onClose`.
 * `closeMs` has to match the animation in the CSS (class `is-closing`).
 * With reduced motion the modal closes at once.
 */
export function useModalClose(onClose: () => void, closeMs: number) {
  const [closing, setClosing] = useState(false)
  const timerRef = useRef<number>()
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  const requestClose = useCallback(() => {
    if (timerRef.current !== undefined) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onCloseRef.current()
      return
    }
    setClosing(true)
    timerRef.current = window.setTimeout(() => onCloseRef.current(), closeMs)
  }, [closeMs])

  useEffect(
    () => () => {
      window.clearTimeout(timerRef.current)
      timerRef.current = undefined
    },
    []
  )

  return { closing, requestClose }
}

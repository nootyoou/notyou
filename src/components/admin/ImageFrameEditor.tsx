import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { FramedImg } from '@/components/common/FramedImg'
import { getPlaceholder, type ImageSection } from '@/lib/imageUrl'
import {
  DEFAULT_FRAMING,
  MAX_ZOOM,
  MIN_ZOOM,
  clampFraming,
  parseFramedUrl,
  withFraming,
  type ImageFraming,
} from '@/lib/imageFraming'

/** The shape of the box this image is shown in on the public site. */
export interface FrameSpec {
  /** width / height, e.g. 3 / 2 */
  aspect: number
  round?: boolean
  /** Where it shows up, e.g. "Identity card". */
  where?: string
}

interface ImageFrameEditorProps {
  url: string
  section: ImageSection
  spec: FrameSpec
  onChange: (url: string) => void
}

interface DragState {
  pointerId: number
  startX: number
  startY: number
  start: ImageFraming
}

/**
 * Drag the photo to move it inside the frame, scroll (or use the slider) to zoom.
 * The result is saved into the image URL (#frame=x,y,zoom) — see lib/imageFraming.ts.
 * Rendered with the same <FramedImg> as the public site, so what you see is what ships.
 */
export function ImageFrameEditor({ url, section, spec, onChange }: ImageFrameEditorProps) {
  const framing = parseFramedUrl(url).framing ?? DEFAULT_FRAMING
  const boxRef = useRef<HTMLDivElement>(null)
  const drag = useRef<DragState | null>(null)
  const [failed, setFailed] = useState(false)

  // Keep the latest values reachable from the native wheel listener below.
  const latest = useRef({ url, framing, onChange })
  latest.current = { url, framing, onChange }

  const commit = (next: ImageFraming) => onChange(withFraming(url, clampFraming(next)))

  useEffect(() => setFailed(false), [url])

  // Native listener: React's onWheel is passive, so it can't stop the modal from scrolling.
  useEffect(() => {
    const box = boxRef.current
    if (!box) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const { url: u, framing: f, onChange: change } = latest.current
      const zoom = f.zoom * (e.deltaY < 0 ? 1.08 : 1 / 1.08)
      change(withFraming(u, clampFraming({ ...f, zoom })))
    }
    box.addEventListener('wheel', onWheel, { passive: false })
    return () => box.removeEventListener('wheel', onWheel)
  }, [])

  /**
   * How far the image overflows the frame on each axis, in px, at a given zoom.
   * With object-position = transform-origin = p%, the image's left edge sits at
   * p * (frameWidth - imageWidth), so moving p by Δ moves the image by Δ * -(overflow).
   * Dividing the drag distance by the overflow makes the photo follow the pointer 1:1.
   */
  const overflowAt = (zoom: number) => {
    const box = boxRef.current
    const img = box?.querySelector('img')
    if (!box || !img || !img.naturalWidth || !img.naturalHeight) return null
    const { width, height } = box.getBoundingClientRect()
    const cover = Math.max(width / img.naturalWidth, height / img.naturalHeight)
    return {
      x: img.naturalWidth * cover * zoom - width,
      y: img.naturalHeight * cover * zoom - height,
    }
  }

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { pointerId: e.pointerId, startX: e.clientX, startY: e.clientY, start: framing }
  }

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d || d.pointerId !== e.pointerId) return
    const overflow = overflowAt(d.start.zoom)
    if (!overflow) return
    const dx = e.clientX - d.startX
    const dy = e.clientY - d.startY
    commit({
      zoom: d.start.zoom,
      x: overflow.x > 0.5 ? d.start.x - (dx / overflow.x) * 100 : d.start.x,
      y: overflow.y > 0.5 ? d.start.y - (dy / overflow.y) * 100 : d.start.y,
    })
  }

  const endDrag = (e: PointerEvent<HTMLDivElement>) => {
    if (drag.current?.pointerId === e.pointerId) drag.current = null
  }

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 10 : 2
    const moves: Record<string, Partial<ImageFraming>> = {
      ArrowLeft: { x: framing.x + step },
      ArrowRight: { x: framing.x - step },
      ArrowUp: { y: framing.y + step },
      ArrowDown: { y: framing.y - step },
      '+': { zoom: framing.zoom + 0.1 },
      '=': { zoom: framing.zoom + 0.1 },
      '-': { zoom: framing.zoom - 0.1 },
    }
    const move = moves[e.key]
    if (!move) return
    e.preventDefault()
    commit({ ...framing, ...move })
  }

  const isDefault = framing.x === 50 && framing.y === 50 && framing.zoom === 1

  return (
    <div className="frame-editor">
      <div className="frame-editor__head">
        <span>Thumbnail framing{spec.where ? ` — ${spec.where}` : ''}</span>
        <button
          type="button"
          className="admin-button admin-button--sm admin-button--ghost"
          disabled={isDefault}
          onClick={() => commit(DEFAULT_FRAMING)}
        >
          Reset
        </button>
      </div>

      <div
        ref={boxRef}
        className={`frame-editor__box ${spec.round ? 'frame-editor__box--round' : ''}`}
        style={{ aspectRatio: String(spec.aspect) }}
        tabIndex={0}
        role="application"
        aria-label="Image framing. Drag or use arrow keys to move, scroll or +/- to zoom."
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onKeyDown={onKeyDown}
      >
        {failed ? (
          <img src={getPlaceholder(section)} alt="" className="frame-editor__img" draggable={false} />
        ) : (
          <FramedImg
            src={url}
            alt="Framing preview"
            className="frame-editor__img"
            draggable={false}
            onError={() => setFailed(true)}
          />
        )}
        <span className="frame-editor__grid" aria-hidden="true" />
      </div>

      <div className="frame-editor__zoom">
        <button
          type="button"
          className="frame-editor__zoom-btn"
          aria-label="Zoom out"
          onClick={() => commit({ ...framing, zoom: framing.zoom - 0.1 })}
        >
          −
        </button>
        <input
          type="range"
          min={MIN_ZOOM}
          max={MAX_ZOOM}
          step={0.01}
          value={framing.zoom}
          aria-label="Zoom"
          onChange={(e) => commit({ ...framing, zoom: Number(e.target.value) })}
        />
        <button
          type="button"
          className="frame-editor__zoom-btn"
          aria-label="Zoom in"
          onClick={() => commit({ ...framing, zoom: framing.zoom + 0.1 })}
        >
          +
        </button>
        <span className="frame-editor__zoom-value">{framing.zoom.toFixed(2)}×</span>
      </div>

      <div className="image-upload__hint">
        Drag the photo to put your face where you want it, scroll to zoom. This only affects
        the thumbnail — the opened (modal) view always shows the whole photo.
      </div>
    </div>
  )
}

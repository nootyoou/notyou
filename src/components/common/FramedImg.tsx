import type { ImgHTMLAttributes } from 'react'
import { framingStyle, parseFramedUrl } from '@/lib/imageFraming'
import '@/styles/framed-image.css'

interface FramedImgProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  /** The stored URL, which may carry framing (`#frame=x,y,zoom`). */
  src: string
  /** false = ignore framing and render the whole image as usual (modals). */
  framed?: boolean
}

/**
 * Drop-in <img> that applies the framing (focus point + zoom) saved in the admin.
 *
 * No framing (or framed={false}): renders a plain <img>, exactly as before.
 * With framing: the className moves to a clipping <span> (so all existing size, border and
 * radius rules still apply to the box) and the inner <img> fills it, zoomed on the focus point.
 */
export function FramedImg({ src, framed = true, className, style, alt, ...rest }: FramedImgProps) {
  const { src: cleanSrc, framing } = parseFramedUrl(src)

  if (!framed || !framing) {
    return <img src={cleanSrc ?? undefined} alt={alt} className={className} style={style} {...rest} />
  }

  return (
    <span className={`framed-img ${className ?? ''}`} style={style}>
      <img src={cleanSrc ?? undefined} alt={alt} className="framed-img__img" style={framingStyle(framing)} {...rest} />
    </span>
  )
}

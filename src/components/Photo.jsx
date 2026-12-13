import { useState } from 'react'
import { pic } from '../data/pictures.js'
import { imgUrl, imgSrcSet, isStock } from '../data/images.js'

export function imgAlt(ref) {
  if (typeof ref === 'number') return `AERIS — ${pic(ref).title}: ${pic(ref).alt}`
  return 'Illustrative architectural photography'
}

/** Responsive image for an AERIS photograph (number) or illustrative photograph ('u:<id>'). */
export default function Photo({ src, sizes = '100vw', className = '', imgClass = '', alt, eager = false, tag, zoom = false, style, parallax, zoomScroll, children, ...rest }) {
  const [loaded, setLoaded] = useState(false)
  const showTag = tag !== false && (tag || isStock(src))
  return (
    <div className={`media ${zoom ? 'media--zoom' : ''} ${className}`} style={style} {...rest}>
      <img
        src={imgUrl(src, 1280)}
        srcSet={imgSrcSet(src)}
        sizes={sizes}
        alt={alt ?? imgAlt(src)}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        fetchpriority={eager ? 'high' : undefined}
        className={`media-img ${loaded ? '' : 'is-loading'} ${imgClass}`}
        onLoad={() => setLoaded(true)}
        onError={() => setLoaded(true)}
        data-parallax={parallax}
        data-zoom={zoomScroll ? '' : undefined}
        style={parallax ? { height: `${100 + parallax * 2.2}%`, marginTop: `-${parallax * 1.1}%` } : undefined}
      />
      {showTag && <span className="media-tag">{tag || 'Illustrative photography'}</span>}
      {children}
    </div>
  )
}

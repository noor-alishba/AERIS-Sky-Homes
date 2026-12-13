import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { gsap, ScrollTrigger, prefersReduced } from '../lib/gsap.js'
import { useApp } from '../lib/app.jsx'
import Photo from './Photo.jsx'
import Split from './Split.jsx'
import TLink, { Btn } from './TLink.jsx'
import { Arrow, Close } from './Icons.jsx'
import { pic } from '../data/pictures.js'

export function SectionHead({ eyebrow, lines, text, align = 'left', children, className = '' }) {
  return (
    <div className={`shead shead--${align} ${className}`}>
      {eyebrow && <div className="eyebrow" data-reveal="up">{eyebrow}</div>}
      <Split as="h2" className="h2" lines={lines} />
      {text && <p className="lede" data-reveal="up" data-delay="0.15">{text}</p>}
      {children}
    </div>
  )
}

/** Animated number that counts when scrolled into view. Non-numeric values just fade. */
export function Counter({ value }) {
  const ref = useRef(null)
  const { loaded } = useApp()
  useLayoutEffect(() => {
    if (!loaded) return
    const el = ref.current
    const m = String(value).match(/^([^\d]*)([\d,.]+)(.*)$/)
    if (!m || prefersReduced()) { el.textContent = value; return }
    const target = parseFloat(m[2].replace(/,/g, ''))
    const dec = (m[2].split('.')[1] || '').length
    const o = { v: 0 }
    const fmt = (v) => m[1] + v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + m[3]
    el.textContent = fmt(0)
    const tw = gsap.to(o, { v: target, duration: 2, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true }, onUpdate: () => (el.textContent = fmt(o.v)) })
    return () => { tw.scrollTrigger?.kill(); tw.kill() }
  }, [value, loaded])
  return <span ref={ref} className="num">{value}</span>
}

/**
 * Horizontal editorial scroller. On desktop the section is made as tall as the horizontal distance and its
 * content is held with CSS `position: sticky` (no GSAP pin-spacers to mis-measure); the track is sized from the
 * viewport height so cards are always fully visible while held. On touch / small screens it is a native swipe row.
 */
export function HScroll({ children, className = '', head }) {
  const wrap = useRef(null)
  const track = useRef(null)
  const { loaded } = useApp()
  const [h, setH] = useState(null)
  useLayoutEffect(() => {
    if (!loaded) return
    const mq = window.matchMedia('(min-width: 901px) and (prefers-reduced-motion: no-preference)')
    let st
    const measure = () => {
      if (!mq.matches) { setH(null); gsap.set(track.current, { x: 0 }); return }
      const dist = Math.max(0, track.current.scrollWidth - window.innerWidth)
      setH(dist + window.innerHeight)
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(track.current)
    mq.addEventListener('change', measure)
    st = ScrollTrigger.create({
      trigger: wrap.current, start: 'top top', end: 'bottom bottom', invalidateOnRefresh: true,
      onUpdate: (self) => {
        if (!mq.matches) return
        const dist = Math.max(0, track.current.scrollWidth - window.innerWidth)
        gsap.to(track.current, { x: -dist * self.progress, duration: 0.6, ease: 'power3.out', overwrite: true })
        track.current.querySelectorAll('[data-hcard] img').forEach((img) => {
          const r = img.closest('[data-hcard]').getBoundingClientRect()
          const c = (r.left + r.width / 2) / window.innerWidth - 0.5
          img.style.transform = `translateX(${c * -8}%) scale(1.15)`
        })
      },
    })
    return () => { ro.disconnect(); mq.removeEventListener('change', measure); st?.kill() }
  }, [loaded])
  useEffect(() => { ScrollTrigger.refresh() }, [h])
  return (
    <section className={`hs ${h ? 'hs--sticky' : ''} ${className}`} ref={wrap} style={h ? { height: h } : undefined}>
      <div className="hs-stick">
        {head}
        <div className="hs-track" ref={track}>{children}</div>
      </div>
    </section>
  )
}

/** Lightbox with a zoom-from-thumbnail (FLIP) transition, keys and swipe. */
export function Lightbox({ items, index, onClose, onIndex, originRect }) {
  const ref = useRef(null)
  const img = useRef(null)
  const touch = useRef(null)
  const item = items[index]
  useEffect(() => {
    document.body.classList.add('is-locked')
    const k = (e) => {
      if (e.key === 'Escape') close()
      if (e.key === 'ArrowRight') onIndex((index + 1) % items.length)
      if (e.key === 'ArrowLeft') onIndex((index - 1 + items.length) % items.length)
    }
    window.addEventListener('keydown', k)
    return () => { window.removeEventListener('keydown', k); document.body.classList.remove('is-locked') }
  })
  useLayoutEffect(() => {
    const el = ref.current
    const ctx = gsap.context(() => {
      gsap.fromTo(el, { backgroundColor: 'rgba(8,12,20,0)' }, { backgroundColor: 'rgba(8,12,20,0.96)', duration: 0.6 })
      gsap.fromTo(el.querySelectorAll('.lb-ui'), { opacity: 0 }, { opacity: 1, duration: 0.6, delay: 0.3 })
      if (originRect && img.current && !prefersReduced()) {
        const r = img.current.getBoundingClientRect()
        gsap.fromTo(img.current,
          { x: originRect.left + originRect.width / 2 - (r.left + r.width / 2), y: originRect.top + originRect.height / 2 - (r.top + r.height / 2), scale: originRect.width / r.width },
          { x: 0, y: 0, scale: 1, duration: 0.9, ease: 'expo.inOut' })
      }
    }, el)
    el.querySelector('.lb-close')?.focus()
    return () => ctx.revert()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useLayoutEffect(() => {
    if (!img.current || prefersReduced()) return
    gsap.fromTo(img.current.querySelector('img'), { scale: 1.06, opacity: 0.4 }, { scale: 1, opacity: 1, duration: 0.9, ease: 'expo.out' })
  }, [index])
  function close() {
    gsap.to(ref.current, { opacity: 0, duration: 0.4, onComplete: onClose })
  }
  const title = typeof item === 'number' ? pic(item).title : 'Illustrative photography'
  const line = typeof item === 'number' ? pic(item).line : 'Representative of the setting and architecture; final design may differ'
  return (
    <div className="lb" ref={ref} role="dialog" aria-modal="true" aria-label="Image viewer"
      onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
      onTouchEnd={(e) => { const d = e.changedTouches[0].clientX - (touch.current ?? 0); if (Math.abs(d) > 50) onIndex((index + (d < 0 ? 1 : -1) + items.length) % items.length) }}>
      <div className="lb-stage" ref={img}>
        <Photo key={index} src={item} eager sizes="90vw" className="lb-photo" tag={false} />
      </div>
      <div className="lb-ui lb-bar">
        <div><b>{title}</b><span>{line}</span></div>
        <div className="num">{String(index + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}</div>
      </div>
      <button className="lb-ui lb-close" onClick={close} aria-label="Close viewer"><Close /></button>
      <button className="lb-ui lb-nav lb-prev" onClick={() => onIndex((index - 1 + items.length) % items.length)} aria-label="Previous image"><span style={{ transform: 'scaleX(-1)', display: 'inline-flex' }}><Arrow size={18} /></span></button>
      <button className="lb-ui lb-nav lb-next" onClick={() => onIndex((index + 1) % items.length)} aria-label="Next image"><Arrow size={18} /></button>
    </div>
  )
}

export function EnquiryBand({ img = 33, title = ['Find your', 'place in the light'], dev }) {
  return (
    <section className="eband">
      <Photo src={img} className="eband-bg" zoomScroll tag={false} />
      <div className="eband-shade" />
      <div className="eband-inner wrap">
        <div className="eyebrow" data-reveal="up">Private enquiries</div>
        <Split as="h2" className="display" lines={title} />
        <p className="lede" data-reveal="up" data-delay="0.1">Viewings are arranged privately, at the sales gallery or on site. Tell us what you are looking for and a residence advisor will reply personally.</p>
        <div className="hero-actions" data-reveal="up" data-delay="0.2">
          <Btn to={dev ? `/contact?development=${dev}` : '/contact'}>Arrange a viewing</Btn>
          <Btn to="/developments" variant="ghost">All developments</Btn>
        </div>
      </div>
    </section>
  )
}

export function useHeroIntro(ref) {
  const { loaded } = useApp()
  useLayoutEffect(() => {
    if (!loaded || !ref.current) return
    const root = ref.current
    const reduced = prefersReduced()
    const ctx = gsap.context(() => {
      if (reduced) return
      const tl = gsap.timeline({ delay: 0.35 })
      const q = (s) => { const l = root.querySelectorAll(s); return l.length ? l : null }
      const add = (s, vars, at) => { const l = q(s); if (l) tl.from(l, vars, at) }
      add('[data-hero-bg]', { scale: 1.18, duration: 2.6, ease: 'expo.out' }, 0)
      add('[data-hero="eyebrow"]', { y: 20, opacity: 0, duration: 1, ease: 'expo.out' }, 0.25)
      add('[data-hero="title"] .sw > span', { yPercent: 115, rotate: 4, duration: 1.35, ease: 'expo.out', stagger: 0.06 }, 0.3)
      add('[data-hero="up"]', { y: 30, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: 0.12 }, 0.7)
      add('[data-hero="fade"]', { opacity: 0, duration: 1.4 }, 1)
    }, root)
    ScrollTrigger.refresh()
    return () => ctx.revert()
  }, [loaded, ref])
}

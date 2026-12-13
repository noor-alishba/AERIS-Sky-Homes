import { useEffect, useRef, useState } from 'react'
import { gsap, prefersReduced } from '../lib/gsap.js'
import { picUrl } from '../data/pictures.js'

const PRELOAD = [3, 4, 6, 20, 21, 25, 30, 31, 8, 14].map((n) => picUrl(n, 1024))

/** Full-screen loader: wordmark reveal + hairline following real asset loading, then lifts away. */
export default function Loader({ onDone }) {
  const ref = useRef(null)
  const [pct, setPct] = useState(0)
  useEffect(() => {
    const reduced = prefersReduced()
    const el = ref.current
    const bar = el.querySelector('.loader-bar i')
    const word = el.querySelectorAll('.loader-word span')
    gsap.fromTo(word, { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: reduced ? 0 : 1.1, ease: 'expo.out', stagger: 0.07 })
    gsap.fromTo(el.querySelector('.loader-sub'), { opacity: 0 }, { opacity: 1, duration: 1, delay: 0.5 })
    let done = 0
    const total = PRELOAD.length + 1
    const prog = { v: 0 }
    const tick = () => {
      done++
      gsap.to(prog, { v: done / total, duration: 0.6, ease: 'power2.out', onUpdate: () => { gsap.set(bar, { scaleX: prog.v }); setPct(Math.round(prog.v * 100)) } })
    }
    const imgs = PRELOAD.map((src) => new Promise((res) => { const i = new Image(); i.onload = i.onerror = () => { tick(); res() }; i.src = src }))
    const fonts = (document.fonts?.ready || Promise.resolve()).then(tick)
    const cap = new Promise((r) => setTimeout(r, 6000)) // never hold the visitor longer than this
    const min = new Promise((r) => setTimeout(r, reduced ? 200 : 1700))
    let cancelled = false
    Promise.all([Promise.race([Promise.all([...imgs, fonts]), cap]), min]).then(() => {
      if (cancelled) return
      gsap.to(prog, { v: 1, duration: 0.4, onUpdate: () => { gsap.set(bar, { scaleX: prog.v }); setPct(Math.round(prog.v * 100)) } })
      const tl = gsap.timeline({ delay: 0.45, onComplete: onDone })
      tl.to(word, { yPercent: -110, opacity: 0, duration: reduced ? 0 : 0.8, ease: 'expo.in', stagger: 0.04 })
        .to([el.querySelector('.loader-bar'), el.querySelector('.loader-sub'), el.querySelector('.loader-count')], { opacity: 0, duration: 0.4 }, '<')
        .to(el, { clipPath: 'inset(0 0 100% 0)', duration: reduced ? 0 : 1.1, ease: 'expo.inOut' }, '-=0.2')
    })
    return () => { cancelled = true }
  }, [onDone])
  return (
    <div className="loader" ref={ref} role="status" aria-label="Loading AERIS">
      <div className="loader-inner">
        <div className="loader-word" style={{ overflow: 'hidden' }}>{'AERIS'.split('').map((c, i) => <span key={i}>{c}</span>)}</div>
        <div className="loader-bar"><i /></div>
        <div className="loader-sub">SKY HOMES</div>
      </div>
      <div className="loader-count">{String(pct).padStart(3, '0')}</div>
    </div>
  )
}

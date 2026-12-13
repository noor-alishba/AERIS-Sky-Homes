import { useEffect, useRef, useState } from 'react'
import { usePageMeta } from '../hooks/usePageMeta.js'
import { useApp } from '../lib/app.jsx'
import { gsap, prefersReduced } from '../lib/gsap.js'
import { Dive } from '../lib/dive.js'
import { pictures, picUrl } from '../data/pictures.js'
import TLink, { Btn } from '../components/TLink.jsx'

const CHAPTERS = [
  { from: 1, to: 17, label: '01 · The Tower', lines: ['Fall Into', 'the Sky'] },
  { from: 18, to: 21, label: '02 · The Hills', lines: ['Follow', 'the Light'] },
  { from: 22, to: 28, label: '03 · The Villa', lines: ['Every Door', 'Stands Open'] },
  { from: 29, to: 33, label: '04 · The Shore', lines: ['Arrive at', 'the Water'] },
]
const chapterOf = (n) => CHAPTERS.findIndex((c) => n >= c.from && n <= c.to)

export default function Experience() {
  usePageMeta('The Dive', 'An endless dive through one ring of 33 AERIS photographs — from the rooftop pool through the penthouse, across the valley to Villa Aeris and down to the sea.')
  const { loaded } = useApp()
  const canvas = useRef(null)
  const ui = useRef(null)
  const dive = useRef(null)
  const [prog, setProg] = useState(0)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const [chapter, setChapter] = useState(0)
  const [shown, setShown] = useState(0)
  const [next, setNext] = useState(5)
  const [hinted, setHinted] = useState(false)
  const heightEl = useRef(null)
  const dot = useRef(null)
  const hNow = useRef(212)
  const headline = useRef(null)
  const cardTxt = useRef(null)

  // keep the page still: the wheel drives the dive instead of the document
  useEffect(() => {
    document.documentElement.style.overflow = 'hidden'
    document.body.classList.add('dive-on')
    return () => { document.documentElement.style.overflow = ''; document.body.classList.remove('dive-on') }
  }, [])

  useEffect(() => {
    if (!loaded) return
    let d
    try {
      d = new Dive(canvas.current, {
        reduced: prefersReduced(),
        onProgress: (p) => setProg(p),
        onState: (s) => {
          const ch = chapterOf(s.cur + 1)
          setChapter((c) => (c === ch ? c : ch))
          setNext((n) => (n === s.next ? n : s.next))
          // height glides
          hNow.current += (s.height - hNow.current) * 0.08
          if (heightEl.current) heightEl.current.textContent = Math.round(hNow.current)
          if (dot.current) dot.current.style.bottom = `${(hNow.current / 240) * 100}%`
        },
      })
    } catch {
      setFailed(true)
      return
    }
    dive.current = d
    const onResize = () => d.resize()
    window.addEventListener('resize', onResize)
    d.preload().then((count) => {
      if (count < 3) { setFailed(true); return }
      setReady(true)
      d.start()
    })
    return () => { window.removeEventListener('resize', onResize); d.destroy(); dive.current = null }
  }, [loaded])

  // input
  useEffect(() => {
    if (!ready) return
    const d = dive.current
    const hint = () => setHinted(true)
    const wheel = (e) => {
      if (e.target.closest?.('.header, .mmenu')) return
      e.preventDefault()
      const mul = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1
      d.push(Math.max(-240, Math.min(240, e.deltaY * mul)) * 0.0022)
      hint()
    }
    let dragging = false
    let lastY = 0
    const down = (e) => { if (e.target !== canvas.current) return; dragging = true; lastY = e.clientY; canvas.current.style.cursor = 'grabbing' }
    const move = (e) => { if (!dragging) return; const dy = e.clientY - lastY; lastY = e.clientY; d.push(-dy * 0.008); hint() }
    const up = () => { dragging = false; if (canvas.current) canvas.current.style.cursor = 'grab' }
    const key = (e) => {
      if (e.target.closest?.('input, textarea, button, a')) { if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return }
      if (e.key === 'ArrowDown' || e.key === 'PageDown') { d.push(0.9); e.preventDefault(); hint() }
      else if (e.key === 'ArrowUp' || e.key === 'PageUp') { d.push(-0.9); e.preventDefault(); hint() }
      else if (e.key === ' ') { d.togglePause(); e.preventDefault(); hint() }
    }
    window.addEventListener('wheel', wheel, { passive: false })
    window.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('wheel', wheel)
      window.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      window.removeEventListener('keydown', key)
    }
  }, [ready])

  // interface entrance
  useEffect(() => {
    if (!ready || prefersReduced()) return
    gsap.fromTo(ui.current.querySelectorAll('[data-rise]'), { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 1.2, ease: 'expo.out', stagger: 0.15, delay: 0.2 })
  }, [ready])

  // headline changes only with the chapter
  useEffect(() => {
    if (!headline.current) return
    const el = headline.current
    const lines = el.querySelectorAll('.dv-line > span')
    const label = el.querySelector('.dv-label')
    if (prefersReduced() || !ready) { setShown(chapter); return }
    const tl = gsap.timeline()
    tl.to(lines, { yPercent: -110, duration: 0.8, ease: 'cubic-bezier(.77,0,.18,1)', stagger: 0.06 })
      .to(label, { opacity: 0, duration: 0.4 }, 0)
      .add(() => setShown(chapter), 0.82)
      .fromTo(lines, { yPercent: 110 }, { yPercent: 0, duration: 0.8, ease: 'cubic-bezier(.77,0,.18,1)', stagger: 0.06, immediateRender: false }, 0.84)
      .to(label, { opacity: 1, duration: 0.5 }, 0.9)
    return () => tl.kill()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chapter])

  useEffect(() => {
    if (cardTxt.current && !prefersReduced()) gsap.fromTo(cardTxt.current, { opacity: 0.2 }, { opacity: 1, duration: 0.35 })
  }, [next])

  const ch = CHAPTERS[shown]
  const np = pictures[next]

  if (failed) {
    return (
      <section className="hero">
        <div className="hero-bg"><img src={picUrl(6, 2048)} alt="AERIS rooftop infinity pool" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /></div>
        <div className="hero-shade" />
        <div className="hero-content">
          <div className="eyebrow">The Dive</div>
          <h1 className="display" style={{ marginTop: 18 }}>The dive needs WebGL 2</h1>
          <div className="hero-meta"><p className="lede">This browser cannot draw the continuous dive, or the photographs could not be reached. The same 33 photographs are in the gallery.</p><div className="hero-actions"><Btn to="/gallery">Open the gallery</Btn><Btn to="/" variant="ghost">Home</Btn></div></div>
        </div>
      </section>
    )
  }

  return (
    <section className="dive" aria-label="The AERIS dive: scroll, drag or use the arrow keys to move through 33 photographs">
      <canvas ref={canvas} className="dive-canvas" />
      <div className="dive-shade-t" /><div className="dive-shade-b" /><div className="dive-vignette" /><div className="p3d-grain" aria-hidden="true" />
      {!ready && (
        <div className="dive-load" role="status">
          <span className="serif">Preparing the dive</span>
          <div className="loader-bar"><i style={{ transform: `scaleX(${prog})` }} /></div>
          <span className="num muted" style={{ fontSize: 12 }}>{Math.round(prog * 33)} / 33 photographs</span>
        </div>
      )}
      <div className="dive-ui" ref={ui} style={{ visibility: ready ? 'visible' : 'hidden' }}>
        <div className="dv-head" ref={headline} data-rise>
          <div className="dv-label"><i />{ch.label}</div>
          <h1 className="dv-title" aria-live="polite">
            {ch.lines.map((l, i) => <span className="dv-line" key={i}><span>{l}</span></span>)}
          </h1>
        </div>
        <div className="dv-cards">
          <button className="dv-card dv-card--next" data-rise onClick={() => { dive.current?.push(1.5); setHinted(true) }} aria-label={`Dive on to ${np.title}`}>
            <img src={picUrl(np.n, 512)} alt="" className="dv-thumb" />
            <span className="dv-card-txt" ref={cardTxt}>
              <span className="dv-k">NEXT</span>
              <b>{np.title}</b>
              <span className="dv-l">{np.line}</span>
            </span>
            <span className="dv-arrow" aria-hidden="true"><svg width="10" height="10" viewBox="0 0 16 16" fill="none"><path d="M2 8h11M9 4l4 4-4 4" stroke="#fff" strokeWidth="2" strokeLinecap="round" /></svg></span>
          </button>
          <div className="dv-card dv-card--h" data-rise>
            <span className="dv-h num"><span ref={heightEl}>212</span><small>m</small></span>
            <span className="dv-hl">above sea level</span>
          </div>
        </div>
        <div className="dv-ruler" data-rise aria-hidden="true">
          {Array.from({ length: 25 }, (_, i) => <i key={i} className={i % 6 === 0 ? 'long' : ''} style={{ bottom: `${(i / 24) * 100}%` }}>{i % 6 === 0 && <em>{i * 10} m</em>}</i>)}
          <b ref={dot} />
        </div>
        <div className={`dv-hint ${hinted ? 'is-gone' : ''}`} data-rise>
          <span className="dv-mouse"><i /></span>
          SCROLL TO DIVE IN
        </div>
        <TLink to="/gallery" className="dv-exit text-link" data-rise>Gallery view</TLink>
      </div>
    </section>
  )
}

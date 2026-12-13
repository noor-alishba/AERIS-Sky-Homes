import { useMemo, useRef, useState, useLayoutEffect } from 'react'
import { usePageMeta } from '../hooks/usePageMeta.js'
import { useReveals } from '../hooks/useReveals.js'
import { gsap, ScrollTrigger, prefersReduced } from '../lib/gsap.js'
import Photo from '../components/Photo.jsx'
import Split from '../components/Split.jsx'
import { Btn } from '../components/TLink.jsx'
import { Lightbox, useHeroIntro } from '../components/Sections.jsx'
import { pictures } from '../data/pictures.js'

import { STOCK } from '../data/images.js'
const RENDERS = Object.values(STOCK)
const TABS = [
  ['all', 'All'],
  ['sky-tower', 'Sky Tower'],
  ['sky-penthouses', 'Penthouse interiors'],
  ['villa-aeris', 'Villa Aeris'],
  ['waterfront', 'Waterfront'],
  ['models', 'Hillside & Private Villas'],
]

export default function Gallery() {
  usePageMeta('Gallery', 'The AERIS photographic gallery: the Sky Tower, its penthouse interiors, Villa Aeris, the waterfront pavilions and architectural models.')
  const root = useRef(null)
  const hero = useRef(null)
  const grid = useRef(null)
  const [tab, setTab] = useState('all')
  const [lb, setLb] = useState(null)
  useReveals(root)
  useHeroIntro(hero)
  const items = useMemo(() => {
    if (tab === 'models') return RENDERS
    const p = pictures.filter((x) => tab === 'all' || x.dev === tab).map((x) => x.n)
    return tab === 'all' ? [...p, ...RENDERS] : p
  }, [tab])

  useLayoutEffect(() => {
    if (!grid.current || prefersReduced()) return
    const els = grid.current.querySelectorAll('.gitem')
    gsap.fromTo(els, { y: 60, opacity: 0 }, { y: 0, opacity: 1, duration: 1, ease: 'expo.out', stagger: { each: 0.035, from: 'start' }, overwrite: true })
    ScrollTrigger.refresh()
  }, [tab])

  return (
    <div ref={root}>
      <section className="phero phero--short gal-hero" ref={hero}>
        <div className="hero-bg"><Photo src={25} eager sizes="100vw" data-hero-bg="" style={{ position: 'absolute', inset: 0 }} tag={false} /></div>
        <div className="hero-shade" />
        <div className="phero-inner">
          <div className="eyebrow" data-hero="eyebrow">Gallery · {pictures.length + RENDERS.length} images</div>
          <Split as="h1" className="display" lines={['Looking', 'further in']} reveal="" data-hero="title" style={{ marginTop: 18 }} />
          <div className="hero-meta">
            <p className="lede" data-hero="up" style={{ maxWidth: 520 }}>Every AERIS photograph, from the open sea to the sea window, and illustrative photography for the two worlds still being built.</p>
            <div className="hero-actions" data-hero="up"><Btn to="/experience" variant="ghost">Watch them as one dive</Btn></div>
          </div>
        </div>
      </section>

      <section className="section--tight gal">
        <div className="wrap">
          <div className="chips gal-tabs" role="tablist" aria-label="Filter gallery">
            {TABS.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'is-on' : ''} onClick={() => setTab(k)}>{l}</button>)}
          </div>
          <div className="ggrid" ref={grid}>
            {items.map((it, i) => (
              <button key={tab + it} className={`gitem gitem--${i % 7}`} onClick={(e) => setLb({ i, rect: e.currentTarget.getBoundingClientRect() })} aria-label={`Open image ${i + 1} of ${items.length}`}>
                <Photo src={it} sizes="(max-width: 600px) 50vw, (max-width: 1100px) 33vw, 25vw" zoom />
                <span className="gitem-cap">{typeof it === 'number' ? `${String(it).padStart(2, '0')} · ${pictures[it - 1].title}` : 'Illustrative photography'}</span>
              </button>
            ))}
          </div>
        </div>
      </section>
      {lb && <Lightbox items={items} index={lb.i} originRect={lb.rect} onIndex={(i) => setLb({ i })} onClose={() => setLb(null)} />}
    </div>
  )
}

import { useLayoutEffect, useRef, useState } from 'react'
import { usePageMeta } from '../hooks/usePageMeta.js'
import { useReveals } from '../hooks/useReveals.js'
import { useApp } from '../lib/app.jsx'
import { ScrollTrigger } from '../lib/gsap.js'
import Photo from '../components/Photo.jsx'
import Split from '../components/Split.jsx'
import TLink from '../components/TLink.jsx'
import { Arrow } from '../components/Icons.jsx'
import { EnquiryBand, useHeroIntro } from '../components/Sections.jsx'
import { HeroFlight } from '../components/Photo3D.jsx'

const CHAPTERS = [
  { id: 'pools', t: 'Infinity pools', where: 'Sky Tower · Level 52', d: 'A heated 25 m pool on the roof of the tower, its edge set exactly on the horizon line. Teak decks, loungers and a glass pavilion at the far end.', imgs: [6, 5], to: '/developments/sky-tower' },
  { id: 'lounge', t: 'Sky lounges', where: 'Sky Penthouses', d: 'A double-aspect lounge in cream and travertine — the city through the side windows, the bay through the glass wall.', imgs: [8, 7], to: '/developments/sky-penthouses' },
  { id: 'library', t: 'Private libraries', where: 'Sky Penthouses', d: 'Walnut shelves from floor to ceiling, a rolling ladder and two sofas deep enough to stay in all afternoon.', imgs: [14, 13], to: '/developments/sky-penthouses' },
  { id: 'dining', t: 'Dining spaces', where: 'Sky Tower', d: 'A long stone table for twelve under glass pendants, with the sunset city across the glass.', imgs: [10, 11], to: '/developments/sky-tower' },
  { id: 'gardens', t: 'Gardens', where: 'Villa Aeris', d: 'Terraced gardens of bougainvillea, lavender and cypress, with stone steps leading down to the water.', imgs: [29, 28], to: '/developments/villa-aeris' },
  { id: 'water', t: 'Waterfront experiences', where: 'Waterfront Residences', d: 'Lantern-lit jetties, private moorings and pavilions that open on every side to calm water.', imgs: [30, 1], to: '/developments/waterfront' },
  { id: 'terraces', t: 'Private terraces', where: 'Sky Tower & Villa Aeris', d: 'A balcony doorway hung with linen above the valley; a loggia of jasmine and lantern light.', imgs: [17, 26], to: '/developments/villa-aeris' },
  { id: 'wellness', t: 'Wellness & stillness', where: 'Villa Aeris & Waterfront', d: 'A reflecting pool crossed by stepping stones, and an over-water lounge built for doing nothing at all.', imgs: [25, 32], to: '/developments/waterfront' },
]

export default function Lifestyle() {
  usePageMeta('Lifestyle & Amenities', 'Infinity pools, sky lounges, private libraries, gardens, waterfront moorings and places of stillness across the AERIS developments.')
  const root = useRef(null)
  const hero = useRef(null)
  const { loaded } = useApp()
  const [active, setActive] = useState(0)
  useReveals(root)
  useHeroIntro(hero)
  useLayoutEffect(() => {
    if (!loaded) return
    const ts = CHAPTERS.map((c, i) => ScrollTrigger.create({ trigger: `#ch-${c.id}`, start: 'top 55%', end: 'bottom 55%', onToggle: (s) => s.isActive && setActive(i) }))
    return () => ts.forEach((t) => t.kill())
  }, [loaded])
  return (
    <div ref={root}>
      <section className="hero" ref={hero}>
        <div className="hero-bg"><HeroFlight chain={[5, 6, 7]} from={0} to={0.95} scrollTo={1.7} triggerRef={hero} atmosphere="bay" fallback={6} label="Flight from the crown to the infinity pool" /></div>
        <div className="hero-shade" />
        <div className="hero-content">
          <div className="eyebrow" data-hero="eyebrow">Lifestyle & amenities</div>
          <Split as="h1" className="display" lines={['Days measured', 'in light']} reveal="" data-hero="title" style={{ marginTop: 18 }} />
          <div className="hero-meta"><p className="lede" data-hero="up" style={{ maxWidth: 520 }}>Pools at the horizon, rooms of books and stone, gardens that step down to the sea. Eight ways of living across the AERIS worlds.</p></div>
        </div>
      </section>

      <section className="section life">
        <div className="wrap life-grid">
          <nav className="life-index" aria-label="Lifestyle chapters">
            <div className="eyebrow">Chapters</div>
            <ol>
              {CHAPTERS.map((c, i) => (
                <li key={c.id}><a href={`#ch-${c.id}`} className={i === active ? 'is-on' : ''} onClick={(e) => { e.preventDefault(); document.getElementById(`ch-${c.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }}><span className="num">0{i + 1}</span>{c.t}</a></li>
              ))}
            </ol>
          </nav>
          <div className="life-chapters">
            {CHAPTERS.map((c, i) => (
              <article id={`ch-${c.id}`} key={c.id} className={`chap chap--${i % 2}`}>
                <div className="chap-imgs">
                  <Photo src={c.imgs[0]} className="chap-a" sizes="(max-width: 900px) 90vw, 46vw" data-reveal="clip" parallax={6} />
                  <Photo src={c.imgs[1]} className="chap-b" sizes="(max-width: 900px) 50vw, 20vw" data-reveal="clip" data-delay="0.15" parallax={12} />
                </div>
                <div className="chap-copy">
                  <span className="eyebrow">{c.where}</span>
                  <Split as="h2" className="h2" lines={[c.t]} />
                  <p className="body" data-reveal="up">{c.d}</p>
                  <TLink to={c.to} className="text-link" data-reveal="up">See the residence <Arrow /></TLink>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section--tight light life-quote">
        <div className="wrap"><Split as="p" className="manifesto serif" lines={['Service is quiet here:', 'concierge, housekeeping and a table', 'reserved whenever you arrive.']} /></div>
      </section>

      <EnquiryBand img={17} title={['Come for', 'the evening light']} />
    </div>
  )
}

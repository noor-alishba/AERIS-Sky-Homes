import { useLayoutEffect, useRef, useState } from 'react'
import { usePageMeta } from '../hooks/usePageMeta.js'
import { useReveals } from '../hooks/useReveals.js'
import { useApp } from '../lib/app.jsx'
import { gsap, prefersReduced } from '../lib/gsap.js'
import Photo from '../components/Photo.jsx'
import Split from '../components/Split.jsx'
import TLink, { Btn } from '../components/TLink.jsx'
import { Arrow } from '../components/Icons.jsx'
import { SectionHead, HScroll, Counter, EnquiryBand, useHeroIntro } from '../components/Sections.jsx'
import { HeroFlight, DevExplorer, ScrollFlight } from '../components/Photo3D.jsx'
import { developments, devPath, explorerItems } from '../data/developments.js'
import { picUrl } from '../data/pictures.js'

const RESIDENCES = [
  { name: 'Crown Penthouses', where: 'Sky Tower · Levels 48–52', size: '560–940 m²', img: 8, to: '/developments/sky-penthouses' },
  { name: 'The Hilltop House', where: 'Villa Aeris · 6.2 ha estate', size: '1,480 m²', img: 21, to: '/developments/villa-aeris' },
  { name: 'Grand Pavilions', where: 'Waterfront · Private jetty', size: '310–420 m²', img: 31, to: '/developments/waterfront' },
  { name: 'Ridge Estates', where: 'Hillside · Wooded ridge', size: '540–760 m²', img: developments[3].cover, to: '/developments/hillside' },
  { name: 'Cliff Villas', where: 'Private Villas · Western cliffs', size: '380–520 m²', img: developments[4].cover, to: '/developments/private-villas' },
]

export default function Home() {
  usePageMeta(null, 'AERIS Sky Homes: a hilltop estate, a tower on the bay, glass pavilions on the water. Six architectural worlds of luxury residences.')
  const root = useRef(null)
  const hero = useRef(null)
  const { loaded } = useApp()
  useReveals(root)
  useHeroIntro(hero)

  useLayoutEffect(() => {
    if (!loaded || prefersReduced()) return
    const ctx = gsap.context(() => {
      gsap.to('.home-hero .hero-content', { y: -140, opacity: 0, ease: 'none', scrollTrigger: { trigger: hero.current, start: 'top top', end: '75% top', scrub: true } })
      gsap.to('.home-hero .hero-index', { y: -80, opacity: 0, ease: 'none', scrollTrigger: { trigger: hero.current, start: 'top top', end: '45% top', scrub: true } })
    }, root)
    return () => ctx.revert()
  }, [loaded])

  return (
    <div ref={root} className="page-home">
      {/* ---------- HERO: a camera flight up the valley to Villa Aeris ---------- */}
      <section className="hero home-hero" ref={hero}>
        <div className="hero-bg">
          <HeroFlight chain={[18, 19, 20, 21]} from={0} to={1.4} scrollTo={2.55} triggerRef={hero} atmosphere="golden" fallback={20} duration={7} label="Flight up the valley to Villa Aeris" />
        </div>
        <div className="hero-shade hero-shade--home" />
        <aside className="hero-index" data-hero="fade" aria-label="AERIS worlds">
          <span className="hero-index-k">Six worlds</span>
          {developments.map((d) => (
            <TLink key={d.slug} to={devPath(d.slug)} className={d.slug === 'villa-aeris' ? 'is-on' : ''}>
              <small>{d.world}</small>{d.short}
            </TLink>
          ))}
        </aside>
        <div className="hero-content">
          <div className="eyebrow" data-hero="eyebrow">World 02 · Villa Aeris · The Valley</div>
          <Split as="h1" className="display home-title" lines={['Where the light', 'comes home']} reveal="" data-hero="title" />
          <div className="hero-meta">
            <p className="lede" data-hero="up">
              A stone estate on the highest hill of the valley, a tower on the bay, pavilions on calm water. Six AERIS worlds, each built around the way light arrives.
            </p>
            <div className="hero-actions" data-hero="up">
              <Btn to="/developments">Explore developments</Btn>
              <Btn to="/architecture" variant="ghost">Discover architecture</Btn>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- STATEMENT ---------- */}
      <section className="section statement">
        <div className="wrap">
          <div className="eyebrow" data-reveal="up">AERIS Sky Homes</div>
          <Split as="p" className="statement-text" lines={['We build few homes, slowly,', 'in places chosen for', 'the way the light falls.']} />
          <div className="statement-nums" data-reveal="stagger">
            <div><b><Counter value="6" /></b><span>architectural worlds</span></div>
            <div><b><Counter value="52" /></b><span>floors at Sky Tower</span></div>
            <div><b><Counter value="6.2 ha" /></b><span>Villa Aeris estate</span></div>
            <div><b><Counter value="25 m" /></b><span>infinity pool at the crown</span></div>
          </div>
        </div>
      </section>

      {/* ---------- DEVELOPMENT EXPLORER (cinematic 3D transitions) ---------- */}
      <section className="section--tight explorer-sec">
        <div className="wrap explorer-head">
          <SectionHead eyebrow="Signature developments" lines={['Travel between', 'the six worlds']} text="Each development is a place in one landscape. Choose a world and the camera leaves the one you are in, crosses the distance and settles into the next. Drag to look around; open the points for details." />
        </div>
        <div className="wrap">
          <DevExplorer items={explorerItems} initial={1} height="min(90vh, 860px)" />
        </div>
      </section>

      {/* ---------- FEATURED DEVELOPMENTS (horizontal) ---------- */}
      <HScroll
        className="home-devs"
        head={
          <div className="hs-head wrap">
            <div>
              <div className="eyebrow">Featured developments</div>
              <h2 className="h2" style={{ marginTop: 16 }}>Six worlds, one light</h2>
            </div>
            <TLink to="/developments" className="text-link hs-all">The portfolio <Arrow /></TLink>
          </div>
        }
      >
        {developments.map((d, i) => (
          <TLink key={d.slug} to={devPath(d.slug)} className={`hcardx hcardx--${i % 3}`} data-hcard>
            <Photo src={d.cover} sizes="(max-width: 900px) 80vw, 40vw" tag={d.illustrative ? 'Illustrative' : false} />
            <div className="hcardx-meta">
              <span className="hcardx-num">World {d.world} · {d.status}</span>
              <h3 className="h3">{d.name}</h3>
              <span className="muted">{d.kind}</span>
            </div>
            <span className="hcardx-go" aria-hidden="true"><Arrow /></span>
          </TLink>
        ))}
      </HScroll>

      {/* ---------- THE AERIS VISION ---------- */}
      <section className="section light vision">
        <div className="wrap grid-12">
          <div className="vision-copy">
            <div className="eyebrow" data-reveal="up">The AERIS vision</div>
            <Split as="h2" className="vision-quote serif" lines={['Every door', 'frames the', 'next room.']} />
            <p className="body" data-reveal="up" style={{ maxWidth: 460, marginTop: 34 }}>
              We design residences as a sequence: a door leads to a room, a room to a window, a window to a horizon. From the rooftop pool you see the valley; from the valley, the villa; from the villa’s garden, the water.
            </p>
            <TLink to="/about" className="text-link" style={{ marginTop: 30 }} data-reveal="up">Our story <Arrow /></TLink>
          </div>
          <div className="vision-imgs">
            <Photo src={9} className="vision-a" data-reveal="clip" parallax={8} sizes="(max-width: 900px) 70vw, 32vw" />
            <Photo src={24} className="vision-b" data-reveal="clip" data-delay="0.2" parallax={12} sizes="(max-width: 900px) 50vw, 22vw" />
            <span className="vision-cap">Thresholds — the travertine portal, Sky Tower; the courtyard door, Villa Aeris</span>
          </div>
        </div>
      </section>

      {/* ---------- ELEVATED LIVING: scroll-controlled flight ---------- */}
      <ScrollFlight
        eyebrow="Elevated living · Sky Tower, level 52"
        title="From the crown into the penthouse"
        chain={[4, 5, 6, 7, 8]}
        atmosphere="bay"
        readout={[150, 234, 212, 212, 212]}
        captions={[
          { title: 'The tower', text: 'Glass, pale stone and loggias rising above the bay.' },
          { title: 'The crown', text: 'Palms, teak decks and a glass pavilion at level 52.' },
          { title: 'Infinity pool', text: 'Heated, 25 m, its edge set on the horizon.' },
          { title: 'Pool pavilion', text: 'Sliding glass opens the sky lounge to the water.' },
          { title: 'Sky lounge', text: 'Cream, travertine and the city on both sides.' },
        ]}
      />

      {/* ---------- PRIVATE RESIDENCES ---------- */}
      <section className="section residences light">
        <div className="wrap">
          <SectionHead eyebrow="Private residences" lines={['Homes of one,', 'never of many']} text="A few residences in each world, each with its own entrance, its own aspect and its own outdoor room." />
          <div className="rlist">
            {RESIDENCES.map((r, i) => (
              <TLink key={r.name} to={r.to} className="rrow" data-reveal="up" data-delay={i * 0.05}>
                <span className="rrow-n num">0{i + 1}</span>
                <span className="rrow-name">{r.name}</span>
                <span className="rrow-where">{r.where}</span>
                <span className="rrow-size num">{r.size}</span>
                <span className="rrow-thumb"><Photo src={r.img} sizes="220px" tag={false} /></span>
                <span className="rrow-go"><Arrow /></span>
              </TLink>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- ARCHITECTURAL GALLERY / DIVE ---------- */}
      <section className="section dive-teaser">
        <div className="wrap grid-12">
          <div className="dt-copy">
            <SectionHead eyebrow="Architectural gallery" lines={['An endless dive', 'through one ring', 'of photographs']} text="Thirty-three photographs, each holding the next in its centre: from open water to the tower, through the penthouse, across the valley to the villa and down to the sea — and round again." />
            <div className="hero-actions" data-reveal="up" style={{ marginTop: 34 }}>
              <Btn to="/experience">Enter the dive</Btn>
              <Btn to="/gallery" variant="ghost">Open the gallery</Btn>
            </div>
          </div>
          <TLink to="/experience" className="dt-zoom" aria-label="Enter the dive" data-reveal="up">
            <ZoomTeaser />
            <span className="dt-badge">Scroll inward ↓</span>
          </TLink>
        </div>
        <div className="marquee" aria-hidden="true">
          <div className="marquee-track">
            {[...Array(2)].flatMap((_, k) => [2, 5, 8, 10, 12, 14, 16, 18, 20, 23, 25, 27, 30, 32].map((n) => <Photo key={k + '-' + n} src={n} sizes="260px" tag={false} className="marquee-item" />))}
          </div>
        </div>
      </section>

      {/* ---------- LOCATION ---------- */}
      <LocationMap />

      <EnquiryBand />
    </div>
  )
}

/* Nested photographs scaling inward: a light echo of the full WebGL dive. */
function ZoomTeaser() {
  const ref = useRef(null)
  const seq = [1, 2, 3, 4, 5, 6]
  useLayoutEffect(() => {
    if (prefersReduced()) return
    const layers = ref.current.querySelectorAll('.zt-layer')
    const st = { t: 0 }
    const tw = gsap.to(st, {
      t: 1, duration: 3.2, ease: 'none', repeat: -1,
      onUpdate: () => layers.forEach((l, i) => { l.style.transform = `scale(${Math.pow(2, st.t) / Math.pow(2, i)})` }),
      onRepeat: () => {
        const imgs = [...layers].map((l) => l.querySelector('img'))
        for (let i = 0; i < imgs.length - 1; i++) imgs[i].src = imgs[i + 1].src
        const k = (ref.current.dataset.k = ((+ref.current.dataset.k || 6) % 33) + 1)
        imgs[imgs.length - 1].src = picUrl(k, 1024)
      },
    })
    return () => tw.kill()
  }, [])
  return (
    <div className="zt" ref={ref} data-k="6">
      {seq.map((n, i) => (
        <div className="zt-layer" key={i} style={{ transform: `scale(${1 / Math.pow(2, i)})`, zIndex: i }}>
          <img src={picUrl(n, 1024)} alt={i === 0 ? 'Photographs nested inside one another' : ''} loading="lazy" />
        </div>
      ))}
    </div>
  )
}

const PINS = [
  { slug: 'sky-tower', x: 58, y: 62, label: 'Sky Tower', note: 'Harbour District' },
  { slug: 'sky-penthouses', x: 61, y: 57, label: 'Sky Penthouses', note: 'Crown of the tower' },
  { slug: 'waterfront', x: 44, y: 76, label: 'Waterfront', note: 'The Shore' },
  { slug: 'villa-aeris', x: 30, y: 38, label: 'Villa Aeris', note: 'The Valley' },
  { slug: 'hillside', x: 72, y: 24, label: 'Hillside Estates', note: 'Wooded hills, lake' },
  { slug: 'private-villas', x: 14, y: 68, label: 'Private Villas', note: 'Western cliffs' },
]

function LocationMap() {
  const [on, setOn] = useState(3)
  return (
    <section className="section locmap">
      <div className="wrap grid-12">
        <div className="locmap-copy">
          <SectionHead eyebrow="Location & lifestyle" lines={['From the bay', 'to the hills']} text="The six worlds sit within an hour of one another: the city and its bay, the river valley, the hills above the lake and the western cliffs." />
          <ul className="loclist" data-reveal="stagger">
            {PINS.map((p, i) => (
              <li key={p.slug}>
                <TLink to={devPath(p.slug)} className={i === on ? 'is-on' : ''} onMouseEnter={() => setOn(i)} onFocus={() => setOn(i)}>
                  <span>{p.label}</span><small>{p.note}</small>
                </TLink>
              </li>
            ))}
          </ul>
        </div>
        <div className="locmap-map" data-reveal="fade">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <linearGradient id="sea" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#1c2a3d" /><stop offset="1" stopColor="#101826" /></linearGradient>
            </defs>
            <rect width="100" height="100" fill="url(#sea)" />
            <path d="M0 0 H100 V58 C88 60 80 66 70 66 C62 66 60 72 52 74 C44 76 40 70 32 72 C22 74 16 64 8 62 L0 60 Z" fill="#26344a" />
            <path d="M8 48 C20 40 26 46 36 40 C48 34 58 44 70 36 C80 30 88 34 100 28" stroke="rgba(216,173,116,.5)" strokeWidth="0.35" fill="none" strokeDasharray="1 1.2" />
            <path d="M20 10 C30 22 24 30 34 38 C44 46 52 52 58 62" stroke="rgba(120,160,200,.55)" strokeWidth="0.6" fill="none" />
            <ellipse cx="76" cy="18" rx="9" ry="4" fill="#1e3046" />
            {[...Array(9)].map((_, i) => <line key={i} x1="0" x2="100" y1={i * 12 + 4} y2={i * 12 + 4} stroke="rgba(255,255,255,.04)" strokeWidth="0.2" />)}
          </svg>
          {PINS.map((p, i) => (
            <TLink key={p.slug} to={devPath(p.slug)} className={`pin ${i === on ? 'is-on' : ''}`} style={{ left: `${p.x}%`, top: `${p.y}%` }} onMouseEnter={() => setOn(i)} aria-label={p.label}>
              <i /><span>{p.label}</span>
            </TLink>
          ))}
          <div className="locmap-legend"><span><i className="lg-river" /> River</span><span><i className="lg-road" /> Coast road</span><span>Schematic, not to scale</span></div>
        </div>
      </div>
    </section>
  )
}

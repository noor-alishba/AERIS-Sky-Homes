import { useLayoutEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { usePageMeta } from '../hooks/usePageMeta.js'
import { useReveals } from '../hooks/useReveals.js'
import { useApp } from '../lib/app.jsx'
import { gsap, prefersReduced } from '../lib/gsap.js'
import Photo from '../components/Photo.jsx'
import Split from '../components/Split.jsx'
import TLink, { Btn } from '../components/TLink.jsx'
import { Arrow, Plus } from '../components/Icons.jsx'
import { SectionHead, Counter, EnquiryBand, Lightbox, useHeroIntro } from '../components/Sections.jsx'
import { HeroFlight, ScrollFlight, DevExplorer } from '../components/Photo3D.jsx'
import { developments, devBySlug, devPath, explorerItems } from '../data/developments.js'
import { pic } from '../data/pictures.js'
import { isStock } from '../data/images.js'
import NotFound from './NotFound.jsx'

export default function Development() {
  const { slug } = useParams()
  const d = devBySlug[slug]
  if (!d) return <NotFound />
  return <DevPage d={d} key={slug} />
}

const capOf = (ref) => (typeof ref === 'number' ? `${pic(ref).title} — ${pic(ref).line}` : 'Illustrative photography')

function DevPage({ d }) {
  usePageMeta(d.name, `${d.name} — ${d.tagline} ${d.intro.slice(0, 120)}`)
  const root = useRef(null)
  const hero = useRef(null)
  const { loaded } = useApp()
  const [open, setOpen] = useState(0)
  const [lb, setLb] = useState(null)
  useReveals(root, [d.slug])
  useHeroIntro(hero)
  const idx = developments.findIndex((x) => x.slug === d.slug)
  const next = developments[(idx + 1) % developments.length]
  const exp = explorerItems[idx]
  const nameLines = d.name.split(' ').length > 2 ? [d.name.split(' ').slice(0, 2).join(' '), d.name.split(' ').slice(2).join(' ')] : [d.name]

  useLayoutEffect(() => {
    if (!loaded || prefersReduced()) return
    const ctx = gsap.context(() => {
      gsap.to('.dev-hero .hero-content', { y: -120, opacity: 0, ease: 'none', scrollTrigger: { trigger: hero.current, start: 'top top', end: '75% top', scrub: true } })
    }, root)
    return () => ctx.revert()
  }, [loaded])

  const hf = d.heroFlight
  return (
    <div ref={root} className={`devpage devpage--${d.layout}`} style={{ '--accent': d.accent }}>
      {/* HERO — its own camera flight and atmosphere */}
      <section className="hero dev-hero" ref={hero}>
        <div className="hero-bg">
          <HeroFlight chain={hf.chain} stock={hf.stock} from={hf.from} to={hf.to} scrollTo={hf.scrollTo} triggerRef={hero} atmosphere={d.atmosphere} fallback={d.hero} duration={hf.stock ? 5 : 6} label={`${d.name}: camera flight`} />
        </div>
        <div className="hero-shade" />
        <div className="hero-content">
          <div className="eyebrow" data-hero="eyebrow">World {d.world} · {d.location}</div>
          <Split as="h1" className="display" lines={nameLines} reveal="" data-hero="title" />
          <div className="hero-meta">
            <p className="lede" data-hero="up">{d.tagline}</p>
            <div className="hero-actions" data-hero="up">
              <Btn to={`/contact?development=${d.slug}`}>Enquire</Btn>
              <a href="#story" className="btn btn--ghost" onClick={(e) => { e.preventDefault(); document.getElementById('story')?.scrollIntoView({ behavior: prefersReduced() ? 'auto' : 'smooth' }) }}><span>{d.flight.eyebrow}</span><span className="btn-arrow">↓</span></a>
            </div>
          </div>
        </div>
        <dl className="dev-hero-facts" data-hero="fade">
          <div><dt>Type</dt><dd>{d.kind}</dd></div>
          <div><dt>Status</dt><dd>{d.status}</dd></div>
          {d.illustrative && <div><dt>Imagery</dt><dd>Illustrative photography</dd></div>}
        </dl>
      </section>

      {/* INTRO */}
      <section className="section dev-intro">
        <div className="wrap grid-12">
          <div className="dev-intro-l">
            <div className="eyebrow" data-reveal="up">World {d.world} · {d.short}</div>
            <Split as="h2" className="h2" lines={[d.tagline]} />
          </div>
          <div className="dev-intro-r">
            <p className="lede" data-reveal="up">{d.intro}</p>
            <div className="hairline" data-reveal="line" style={{ margin: '40px 0' }} />
            <div className="dev-specs" data-reveal="stagger">
              {d.specs.map(([k, v]) => (
                <div key={k}><span className="dev-spec-v"><Counter value={v} /></span><span className="dev-spec-k">{k}</span></div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SCROLL STORY — unique per development */}
      <div id="story">
        <ScrollFlight eyebrow={d.flight.eyebrow} title={d.flight.title} chain={d.flight.chain} stack={d.flight.stack} captions={d.flight.captions} readout={d.flight.readout} atmosphere={d.atmosphere} />
      </div>

      {d.layout === 'vertical' && <Levels />}

      {/* FEATURES — composition differs by development */}
      <section className={`dev-features dev-features--${d.layout}`}>
        {d.features.map((f, i) => (
          <article key={f.title} className={`feat ${i % 2 ? 'feat--r' : ''}`}>
            <div className="feat-media">
              <Photo src={f.img} sizes="(max-width: 900px) 100vw, 60vw" data-reveal={i % 2 ? 'clip-x' : 'clip'} parallax={7} />
            </div>
            <div className="feat-copy">
              <span className="feat-n num">0{i + 1}</span>
              <Split as="h3" className="h2" lines={[f.title]} />
              <p className="body" data-reveal="up">{f.text}</p>
              <span className="feat-cap" data-reveal="up">{capOf(f.img)}</span>
            </div>
          </article>
        ))}
      </section>

      {/* LOOK AROUND — drag + hotspots */}
      <section className="section dev-model" id="model">
        <div className="wrap dev-model-head">
          <SectionHead eyebrow="Look around" lines={['Step into', 'the scene']} text="A three-dimensional view built from the photography. Drag to look around, step closer or back, and open the points for details." />
        </div>
        <div className="wrap">
          <DevExplorer items={[exp]} single height="min(84vh, 780px)" />
        </div>
      </section>

      {/* RESIDENCES */}
      <section className="section light dev-res">
        <div className="wrap grid-12">
          <div className="dev-res-l">
            <SectionHead eyebrow="Residences" lines={['Choose your', 'place in it']} />
            <Photo src={d.cover} sizes="30vw" className="dev-res-img" data-reveal="clip" />
          </div>
          <div className="dev-res-r">
            {d.residences.map(([name, where, text], i) => (
              <div key={name} className={`acc ${open === i ? 'is-open' : ''}`} data-reveal="up">
                <button className="acc-btn" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}>
                  <span className="num acc-n">0{i + 1}</span>
                  <span className="acc-t">{name}</span>
                  <span className="acc-w">{where}</span>
                  <span className="acc-i"><Plus /></span>
                </button>
                <div className="acc-p"><div><p className="body">{text}</p><TLink to={`/contact?development=${d.slug}`} className="text-link">Request floor plans <Arrow /></TLink></div></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* AMENITIES */}
      <section className="section dev-amen">
        <div className="wrap grid-12">
          <div className="dev-amen-l"><SectionHead eyebrow="Amenities" lines={['Everything', 'within reach']} /></div>
          <ul className="amen" data-reveal="stagger">
            {d.amenities.map((a, i) => <li key={a}><span className="num">{String(i + 1).padStart(2, '0')}</span>{a}</li>)}
          </ul>
        </div>
      </section>

      {/* GALLERY */}
      <section className="section--tight dev-gal">
        <div className="wrap dev-gal-head">
          <div className="eyebrow" data-reveal="up">Gallery · {d.gallery.length} images</div>
          <TLink to="/gallery" className="text-link" data-reveal="up">Full gallery <Arrow /></TLink>
        </div>
        <div className="dev-gal-row" tabIndex={0} aria-label="Image gallery, scroll horizontally">
          {d.gallery.map((g, i) => (
            <button key={i} className={`dev-gal-item dev-gal-item--${i % 3}`} onClick={(e) => setLb({ i, rect: e.currentTarget.getBoundingClientRect() })} aria-label={`Open image ${i + 1}`}>
              <Photo src={g} sizes="40vw" zoom tag={isStock(g) ? 'Illustrative' : false} />
            </button>
          ))}
        </div>
      </section>

      {/* LOCATION */}
      <section className="section dev-loc">
        <div className="wrap grid-12">
          <div className="dev-loc-l"><SectionHead eyebrow="Location" lines={[d.location]} text={d.locationText} /></div>
          <dl className="dev-dist" data-reveal="stagger">
            {d.distances.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
          </dl>
        </div>
      </section>

      {/* NEXT WORLD */}
      <TLink to={devPath(next.slug)} className="dev-next">
        <Photo src={next.hero} sizes="100vw" tag={false} parallax={10} />
        <div className="dev-next-inner wrap">
          <span className="eyebrow">Next world · {next.world}</span>
          <span className="display">{next.short}</span>
          <span className="text-link">Continue <Arrow /></span>
        </div>
      </TLink>

      <EnquiryBand img={typeof d.cover === 'number' ? d.cover : 33} title={['Arrange a private', `viewing of ${d.short}`]} dev={d.slug} />
      {lb && <Lightbox items={d.gallery} index={lb.i} originRect={lb.rect} onIndex={(i) => setLb({ i })} onClose={() => setLb(null)} />}
    </div>
  )
}

/* Sky Tower only: the building as a stack of levels */
function Levels() {
  const rows = [
    ['52', 'The Crown', 'Rooftop terrace, infinity pool, glass pavilion'],
    ['48–51', 'Crown Penthouses', 'One residence per floor'],
    ['32–47', 'Horizon Residences', 'Full-width loggias facing the bay'],
    ['6–31', 'Sky Residences', 'Corner living rooms on every plan'],
    ['1–5', 'Garden Podium', 'Lobby, spa, residents’ library'],
    ['0', 'Promenade', 'Marina berths and riverside walk'],
  ]
  return (
    <section className="section levels">
      <div className="wrap grid-12">
        <div className="levels-l"><SectionHead eyebrow="Section through the tower" lines={['Fifty-two', 'floors, five worlds']} /></div>
        <ol className="levels-list">
          {rows.map(([lv, t, s], i) => (
            <li key={lv} data-reveal="up" data-delay={i * 0.05}>
              <span className="levels-lv num">{lv}</span>
              <span className="levels-t">{t}</span>
              <span className="levels-s">{s}</span>
              <i className="levels-bar" style={{ '--w': `${100 - i * 12}%` }} />
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

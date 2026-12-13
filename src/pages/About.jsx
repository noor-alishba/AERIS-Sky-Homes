import { useRef } from 'react'
import { usePageMeta } from '../hooks/usePageMeta.js'
import { useReveals } from '../hooks/useReveals.js'
import Photo from '../components/Photo.jsx'
import Split from '../components/Split.jsx'
import { Btn } from '../components/TLink.jsx'
import { SectionHead, Counter, EnquiryBand, useHeroIntro } from '../components/Sections.jsx'
import { HeroFlight } from '../components/Photo3D.jsx'

const VALUES = [
  ['Patience', 'We buy land years before we build on it, and study the light on it for a full year first.'],
  ['Few, not many', 'A handful of residences in each world, so that every one has its own view and its own way in.'],
  ['Made to last', 'Solid materials, hand finishes and details designed to be repaired rather than replaced.'],
  ['Discretion', 'Viewings by appointment, private sales, and no names on any door.'],
]

const STEPS = [
  ['The first sketch', 'A single drawing of a rooftop pool running into the horizon — the idea that became the Sky Tower.'],
  ['The tower on the bay', 'Fifty-two floors on the north shore, each turned a degree toward the evening sun.'],
  ['The house on the hill', 'Villa Aeris: a stone estate among vineyards and olive trees, built with local masons.'],
  ['Glass on the water', 'Five pavilions in a sheltered bay, joined to the shore by lantern-lit jetties.'],
  ['Hills and cliffs', 'Hillside Estates above the lake and Private Villas on the western cliffs, now in design.'],
]

export default function About() {
  usePageMeta('About AERIS', 'AERIS Sky Homes designs a small number of residences in exceptional places — a tower, a villa, pavilions on the water — built around the arrival of light.')
  const root = useRef(null)
  const hero = useRef(null)
  useReveals(root)
  useHeroIntro(hero)
  return (
    <div ref={root}>
      <section className="hero" ref={hero}>
        <div className="hero-bg"><HeroFlight chain={[16, 17, 18, 19]} from={0.3} to={1.9} scrollTo={2.7} triggerRef={hero} atmosphere="golden" fallback={18} label="From the primary suite out over the valley" /></div>
        <div className="hero-shade" />
        <div className="hero-content">
          <div className="eyebrow" data-hero="eyebrow">About AERIS</div>
          <Split as="h1" className="display" lines={['Follow', 'the light']} reveal="" data-hero="title" style={{ marginTop: 18 }} />
          <div className="hero-meta"><p className="lede" data-hero="up" style={{ maxWidth: 520 }}>A residential developer and design studio that builds few homes, slowly, in places chosen for the way the light falls.</p></div>
        </div>
      </section>

      <section className="section light about-story">
        <div className="wrap grid-12">
          <div className="about-story-l">
            <div className="eyebrow" data-reveal="up">Our story</div>
            <Split as="h2" className="h2" lines={['A name taken', 'from the air']} />
            <Photo src={16} className="about-img" sizes="(max-width: 900px) 90vw, 36vw" data-reveal="clip" parallax={8} />
          </div>
          <div className="about-story-r">
            <p className="lede" data-reveal="up">AERIS began with a simple question: what would a home look like if it were planned around a single hour of the day — the hour before sunset, when everything turns gold?</p>
            <p className="body" data-reveal="up">The answer became a way of working. We choose sites for their light before their address. We design sequences of rooms rather than floor plans, so that every door frames the next space and every window frames a horizon. And we build with materials that are what they appear to be: stone, timber, bronze, linen.</p>
            <p className="body" data-reveal="up">Today the studio’s work spans six worlds — from a tower on the bay to villas on a cliff — each one different in form, but the same in intent.</p>
            <Photo src={27} className="about-img2" sizes="(max-width: 900px) 70vw, 28vw" data-reveal="clip" parallax={10} />
          </div>
        </div>
      </section>

      <section className="section about-nums">
        <div className="wrap about-nums-grid" data-reveal="stagger">
          {[['6', 'architectural worlds'], ['33', 'rooms and places photographed in one continuous journey'], ['1', 'hour of light every plan is drawn around'], ['0', 'names on any door']].map(([v, k]) => (
            <div key={k}><b className="num"><Counter value={v} /></b><span>{k}</span></div>
          ))}
        </div>
      </section>

      <section className="section about-values">
        <div className="wrap">
          <SectionHead eyebrow="What we hold to" lines={['Four quiet', 'commitments']} />
          <div className="values">
            {VALUES.map(([t, d], i) => (
              <div key={t} className="value" data-reveal="up" data-delay={i * 0.08}>
                <span className="num">0{i + 1}</span><h3 className="h3">{t}</h3><p className="body">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section light about-time">
        <div className="wrap grid-12">
          <div className="about-time-l"><SectionHead eyebrow="The journey so far" lines={['From one sketch', 'to six worlds']} /><Photo src={5} className="about-time-img" sizes="30vw" data-reveal="clip" /></div>
          <ol className="timeline">
            {STEPS.map(([t, d], i) => (
              <li key={t} data-reveal="up"><span className="tl-dot" /><span className="num tl-n">Chapter {String(i + 1).padStart(2, '0')}</span><h3 className="h3">{t}</h3><p className="body">{d}</p></li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section about-dive">
        <div className="wrap about-dive-inner">
          <Photo src={33} className="about-dive-img" sizes="100vw" data-reveal="clip" zoomScroll tag={false} />
          <div className="about-dive-copy">
            <Split as="h2" className="h1" lines={['See it all as', 'one journey']} />
            <p className="lede" data-reveal="up">Thirty-three photographs, each inside the last, from the rooftop pool to the sea window and back.</p>
            <div data-reveal="up" style={{ marginTop: 28 }}><Btn to="/experience">Enter the dive</Btn></div>
          </div>
        </div>
      </section>

      <EnquiryBand img={21} title={['Meet the', 'people behind it']} />
    </div>
  )
}

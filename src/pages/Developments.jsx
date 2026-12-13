import { useRef, useState } from 'react'
import { usePageMeta } from '../hooks/usePageMeta.js'
import { useReveals } from '../hooks/useReveals.js'
import Photo from '../components/Photo.jsx'
import Split from '../components/Split.jsx'
import TLink, { Btn } from '../components/TLink.jsx'
import { Arrow } from '../components/Icons.jsx'
import { EnquiryBand, useHeroIntro } from '../components/Sections.jsx'
import { developments, devPath } from '../data/developments.js'

const FILTERS = ['All', 'City', 'Country', 'Coast']
const GROUP = { 'sky-tower': 'City', 'sky-penthouses': 'City', 'villa-aeris': 'Country', hillside: 'Country', waterfront: 'Coast', 'private-villas': 'Coast' }

export default function Developments() {
  usePageMeta('Our Developments', 'Six AERIS developments: Sky Tower, Villa Aeris, Waterfront Residences, Hillside Estates, Private Villas and Sky Penthouses.')
  const root = useRef(null)
  const hero = useRef(null)
  const [filter, setFilter] = useState('All')
  useReveals(root)
  useHeroIntro(hero)
  const list = developments.filter((d) => filter === 'All' || GROUP[d.slug] === filter)


  return (
    <div ref={root}>
      <section className="phero devs-hero" ref={hero}>
        <div className="devs-hero-strip" aria-hidden="true">
          {developments.map((d) => d.hero).map((s, i) => (
            <Photo key={i} src={s} eager={i < 3} sizes="20vw" tag={false} data-hero-bg={i === 0 ? '' : undefined} />
          ))}
        </div>
        <div className="hero-shade" />
        <div className="phero-inner">
          <div className="eyebrow" data-hero="eyebrow">Our developments · 06 worlds</div>
          <Split as="h1" className="display" lines={['Six worlds', 'of light']} reveal="" data-hero="title" style={{ marginTop: 18 }} />
          <div className="hero-meta">
            <p className="lede" data-hero="up" style={{ maxWidth: 560 }}>A tower, a penthouse collection, a stone villa, eight hillside estates, pavilions on the water and villas on a cliff. Different light, different materials — one way of thinking about arrival.</p>
          </div>
        </div>
      </section>

      {/* index — hover reveals an inline thumbnail */}
      <section className="section dindex">
        <div className="wrap">
          <div className="dindex-top">
            <div className="eyebrow" data-reveal="up">Index</div>
            <div className="chips" role="tablist" aria-label="Filter developments" data-reveal="up">
              {FILTERS.map((f) => <button key={f} role="tab" aria-selected={f === filter} className={f === filter ? 'is-on' : ''} onClick={() => setFilter(f)}>{f}</button>)}
            </div>
          </div>
          <div className="dindex-list">
            {list.map((d) => (
              <TLink key={d.slug} to={devPath(d.slug)} className="drow">
                <span className="drow-thumb"><Photo src={d.hero} sizes="200px" tag={false} /></span>
                <span className="drow-n">W{d.world}</span>
                <span className="drow-name">{d.name}</span>
                <span className="drow-kind">{d.kind}</span>
                <span className="drow-loc">{d.location}</span>
                <span className="drow-status">{d.status}</span>
                <span className="drow-go"><Arrow /></span>
              </TLink>
            ))}
          </div>
        </div>
      </section>

      {/* feature blocks — each world its own composition */}
      {developments.map((d, i) => (
        <section key={d.slug} className={`dblock dblock--${i % 3}`} style={{ '--accent': d.accent }}>
          <div className="wrap dblock-grid">
            <TLink to={devPath(d.slug)} className="dblock-media" aria-label={`Open ${d.name}`}>
              <Photo src={d.hero} sizes="(max-width: 900px) 100vw, 62vw" data-reveal={i % 2 ? 'clip-x' : 'clip'} parallax={6} zoom tag={d.illustrative ? 'Illustrative photography' : false} />
            </TLink>
            <div className="dblock-copy">
              <div className="dblock-world" data-reveal="up"><span>World {d.world}</span><i /> {d.atmosphere}</div>
              <Split as="h2" className="h2" lines={[d.name]} />
              <p className="serif dblock-tag" data-reveal="up">{d.tagline}</p>
              <p className="body" data-reveal="up">{d.intro}</p>
              <dl className="dblock-specs" data-reveal="stagger">
                {d.specs.slice(0, 4).map(([k, v]) => <div key={k}><dt>{k}</dt><dd className="num">{v}</dd></div>)}
              </dl>
              <div className="hero-actions" data-reveal="up">
                <Btn to={devPath(d.slug)} variant={i % 3 === 1 ? 'dark' : 'solid'}>Explore {d.short}</Btn>
              </div>
            </div>
          </div>
        </section>
      ))}

      <EnquiryBand img={25} title={['Not sure which', 'world is yours?']} />
    </div>
  )
}

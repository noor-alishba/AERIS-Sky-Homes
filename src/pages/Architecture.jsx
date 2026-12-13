import { useRef } from 'react'
import { usePageMeta } from '../hooks/usePageMeta.js'
import { useReveals } from '../hooks/useReveals.js'
import Photo from '../components/Photo.jsx'
import Split from '../components/Split.jsx'
import { Btn } from '../components/TLink.jsx'
import { SectionHead, HScroll, Counter, EnquiryBand, useHeroIntro } from '../components/Sections.jsx'
import { HeroFlight, DevExplorer, ScrollFlight } from '../components/Photo3D.jsx'
import { explorerItems } from '../data/developments.js'

const PRINCIPLES = [
  { n: '01', t: 'Light first', d: 'Every plan starts from where the sun stands at six in the evening. Rooms are turned, cut and opened until the last light reaches them.', img: 17 },
  { n: '02', t: 'The threshold', d: 'Doors are the most designed objects we make: travertine portals, bronze frames, oak leaves three metres tall. Each one frames the next room before you enter it.', img: 13 },
  { n: '03', t: 'Material honesty', d: 'Stone is solid stone, timber is solid timber. Nothing is clad to look like something else, so surfaces age rather than wear out.', img: 23 },
  { n: '04', t: 'The horizon line', d: 'Pools, sills and terrace edges are set to meet the horizon. From inside, the water outside and the sea beyond read as one surface.', img: 6 },
  { n: '05', t: 'A sequence of rooms', d: 'We design the walk, not just the rooms: from the lift to the lounge, the lounge to the dining room, the dining room to the gallery.', img: 12 },
]

const MATERIALS = [
  { t: 'Travertine', d: 'Honed, unfilled, laid in long bands through the Sky Tower penthouse.', img: 9 },
  { t: 'Walnut', d: 'Solid walnut shelving and panelling, oiled, never lacquered.', img: 14 },
  { t: 'Bronze', d: 'Hand-patinated frames for doors and windows that darken with age.', img: 11 },
  { t: 'Oak', d: 'Three-metre doors in quarter-sawn oak at Villa Aeris.', img: 22 },
  { t: 'Limestone', d: 'Floors and stairs cut from one quarry, with iron balustrades.', img: 23 },
  { t: 'Linen & timber', d: 'Soft linen against timber ceilings in the water pavilions.', img: 32 },
]


export default function Architecture() {
  usePageMeta('Architecture', 'The AERIS architectural philosophy: light first, designed thresholds, honest materials and a sequence of rooms that ends at the horizon.')
  const root = useRef(null)
  const hero = useRef(null)
  useReveals(root)
  useHeroIntro(hero)
  return (
    <div ref={root}>
      <section className="hero arch-hero" ref={hero}>
        <div className="hero-bg"><HeroFlight chain={[3, 4, 5]} from={0} to={0.85} scrollTo={1.6} triggerRef={hero} atmosphere="bay" fallback={4} label="Flight up AERIS Sky Tower" /></div>
        <div className="hero-shade" />
        <div className="hero-content">
          <div className="eyebrow" data-hero="eyebrow">Architecture</div>
          <Split as="h1" className="display" lines={['Built around', 'the arrival', 'of light']} reveal="" data-hero="title" style={{ marginTop: 18 }} />
          <div className="hero-meta"><p className="lede" data-hero="up" style={{ maxWidth: 520 }}>How AERIS designs: the principles, the materials and the structure behind each of the six worlds.</p></div>
        </div>
      </section>

      <section className="section light arch-manifesto">
        <div className="wrap">
          <div className="eyebrow" data-reveal="up">Philosophy</div>
          <Split as="p" className="manifesto serif" lines={['We do not design buildings to be looked at.', 'We design them to be looked out of —', 'and then walked through, one door at a time,', 'until the last room opens onto the horizon.']} />
        </div>
      </section>

      <HScroll className="arch-principles" head={<div className="hs-head wrap"><div className="eyebrow">Five principles</div><Split as="h2" className="h2" lines={['A design', 'language']} /></div>}>
        {PRINCIPLES.map((p) => (
          <article className="pcard" key={p.n} data-hcard>
            <Photo src={p.img} sizes="(max-width: 900px) 80vw, 34vw" tag={false} />
            <div className="pcard-copy"><span className="num">{p.n}</span><h3 className="h3">{p.t}</h3><p className="body">{p.d}</p></div>
          </article>
        ))}
      </HScroll>

      <section className="section arch-models">
        <div className="wrap"><SectionHead eyebrow="Six compositions" lines={['Tower, estate,', 'pavilion, cliff']} text="Move between the six developments in three dimensions. The camera leaves one setting, crosses the landscape and settles into the next; light and atmosphere change with it." /></div>
        <div className="wrap"><DevExplorer items={explorerItems} initial={0} height="min(86vh, 800px)" /></div>
      </section>

      <section className="section arch-structure">
        <div className="wrap grid-12">
          <div className="arch-structure-l">
            <SectionHead eyebrow="Structural details · Sky Tower" lines={['Engineered', 'to disappear']} text="A concrete core carries the tower so the façade can be almost entirely glass. Deep loggias wrap every floor, shading the glass and giving each residence an outdoor room; the slabs are cast thinner at the edge so the glass meets them as a hairline." />
          </div>
          <div className="arch-figs" data-reveal="stagger">
            {[['52', 'floors'], ['2.4 m', 'deep loggias'], ['3.6 m', 'penthouse ceilings'], ['14 m', 'core-to-glass span'], ['25 m', 'crown pool'], ['234 m', 'height at the crown']].map(([v, k]) => (
              <div key={k}><b><Counter value={v} /></b><span>{k}</span></div>
            ))}
          </div>
        </div>
      </section>

      <ScrollFlight
        eyebrow="Thresholds"
        title="A sequence of doors, Sky Penthouses"
        chain={[9, 10, 11, 12, 13, 14]}
        atmosphere="interior"
        captions={[
          { title: 'Travertine portal', text: 'A deep stone frame between lounge and dining.' },
          { title: 'Dining room', text: 'The table aligned on the axis of the doors.' },
          { title: 'Bronze doors', text: 'Patinated frames that darken with age.' },
          { title: 'The gallery', text: 'Lit niches pace the corridor.' },
          { title: 'Library door', text: 'Stone edged in bronze.' },
          { title: 'The library', text: 'The sequence ends in walnut and books.' },
        ]}
      />

      <section className="section light arch-materials">
        <div className="wrap">
          <SectionHead eyebrow="Materials & craft" lines={['Six materials,', 'used honestly']} />
          <div className="mats">
            {MATERIALS.map((m, i) => (
              <article key={m.t} className={`mat mat--${i % 3}`}>
                <Photo src={m.img} sizes="(max-width: 900px) 100vw, 33vw" data-reveal="clip" data-delay={(i % 3) * 0.1} zoom />
                <h3 className="h3" data-reveal="up">{m.t}</h3>
                <p className="body" data-reveal="up">{m.d}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section arch-process">
        <div className="wrap grid-12">
          <div className="arch-process-l"><SectionHead eyebrow="Craftsmanship" lines={['From quarry', 'to keys']} /></div>
          <ol className="process" data-reveal="stagger">
            {[['Site & sun study', 'A year of light readings on every plot before a line is drawn.'], ['Full-scale mock-ups', 'Doors, windows and a corner of each façade are built at full size first.'], ['Single-source materials', 'Each stone and timber comes from one quarry or one forest, for consistent colour.'], ['Hand finishing', 'Plaster, oil and patina applied by hand on site.'], ['Handover', 'Each residence is walked with its owner, room by room, before the keys.']].map(([t, d], i) => (
              <li key={t}><span className="num">0{i + 1}</span><div><h3 className="h3">{t}</h3><p className="body">{d}</p></div></li>
            ))}
          </ol>
        </div>
        <div className="wrap" style={{ marginTop: 60 }} data-reveal="up"><Btn to="/developments">See the developments</Btn></div>
      </section>

      <EnquiryBand img={13} title={['Walk the rooms', 'in person']} />
    </div>
  )
}

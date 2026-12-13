import { usePageMeta } from '../hooks/usePageMeta.js'
import { HeroFlight } from '../components/Photo3D.jsx'
import { Btn } from '../components/TLink.jsx'

export default function NotFound() {
  usePageMeta('Page not found', 'This page does not exist.')
  return (
    <section className="hero">
      <div className="hero-bg"><HeroFlight chain={[33, 1, 2]} from={0} to={1} atmosphere="shore" fallback={1} label="Out through the sea window to open water" /></div>
      <div className="hero-shade" />
      <div className="hero-content">
        <div className="eyebrow">Error 404</div>
        <h1 className="display" style={{ marginTop: 18 }}>Lost at sea</h1>
        <div className="hero-meta"><p className="lede">The page you are looking for has drifted out of view.</p><div className="hero-actions"><Btn to="/">Back to AERIS</Btn><Btn to="/developments" variant="ghost">Developments</Btn></div></div>
      </div>
    </section>
  )
}

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Routes, Route, useLocation, useNavigate } from 'react-router-dom'
import { AppCtx } from './lib/app.jsx'
import { gsap, ScrollTrigger, prefersReduced } from './lib/gsap.js'
import Header from './components/Header.jsx'
import Footer from './components/Footer.jsx'
import Loader from './components/Loader.jsx'
import Home from './pages/Home.jsx'
import Developments from './pages/Developments.jsx'
import Development from './pages/Development.jsx'
import Architecture from './pages/Architecture.jsx'
import Lifestyle from './pages/Lifestyle.jsx'
import Gallery from './pages/Gallery.jsx'
import About from './pages/About.jsx'
import Contact from './pages/Contact.jsx'
import Experience from './pages/Experience.jsx'
import NotFound from './pages/NotFound.jsx'

const LABELS = { '/': 'AERIS', '/developments': 'Developments', '/architecture': 'Architecture', '/lifestyle': 'Lifestyle', '/gallery': 'Gallery', '/about': 'About', '/contact': 'Contact', '/experience': 'The Dive' }

export default function App() {
  const location = useLocation()
  const navigate = useNavigate()
  const [loaded, setLoaded] = useState(false)
  const busy = useRef(false)
  const curtain = useRef(null)
  const [label, setLabel] = useState('AERIS')

  const go = useCallback((to) => {
    const [path, hash] = to.split('#')
    if (path === location.pathname) {
      if (hash) document.getElementById(hash)?.scrollIntoView({ behavior: prefersReduced() ? 'auto' : 'smooth' })
      else window.scrollTo({ top: 0, behavior: prefersReduced() ? 'auto' : 'smooth' })
      return
    }
    if (busy.current) return
    if (prefersReduced()) { navigate(to); window.scrollTo(0, 0); return }
    busy.current = true
    const seg = path.startsWith('/developments/') ? path.split('/')[2].replace(/-/g, ' ') : LABELS[path] || 'AERIS'
    setLabel(seg)
    const el = curtain.current
    const panels = el.querySelectorAll('.curtain-panel')
    const lab = el.querySelector('.curtain-label')
    gsap.timeline()
      .set(panels, { transformOrigin: 'bottom' })
      .to(panels, { scaleY: 1, duration: 0.75, ease: 'expo.inOut', stagger: 0.08 })
      .fromTo(lab, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.45, ease: 'expo.out' }, '-=0.25')
      .add(() => {
        navigate(to)
        window.scrollTo(0, 0)
      })
      .add(() => {}, '+=0.12')
      .add(() => ScrollTrigger.refresh())
      .to(lab, { opacity: 0, y: -10, duration: 0.3 })
      .set(panels, { transformOrigin: 'top' })
      .to([...panels].reverse(), { scaleY: 0, duration: 0.85, ease: 'expo.inOut', stagger: 0.08, onComplete: () => { busy.current = false } }, '-=0.1')
  }, [location.pathname, navigate])

  // back / forward buttons: no curtain, but reset scroll
  const lastPath = useRef(location.pathname)
  useEffect(() => {
    if (lastPath.current !== location.pathname && !busy.current) window.scrollTo(0, 0)
    lastPath.current = location.pathname
  }, [location.pathname])

  useEffect(() => { if ('scrollRestoration' in history) history.scrollRestoration = 'manual' }, [])

  const onLoaded = useCallback(() => setLoaded(true), [])
  const ctx = useMemo(() => ({ loaded, go }), [loaded, go])
  const fullscreen = location.pathname === '/experience'

  return (
    <AppCtx.Provider value={ctx}>
      <a href="#main" className="skip-link">Skip to content</a>
      {!loaded && <Loader onDone={onLoaded} />}
      <Header />
      <main id="main" key={location.pathname}>
        <Routes location={location}>
          <Route path="/" element={<Home />} />
          <Route path="/developments" element={<Developments />} />
          <Route path="/developments/:slug" element={<Development />} />
          <Route path="/architecture" element={<Architecture />} />
          <Route path="/lifestyle" element={<Lifestyle />} />
          <Route path="/gallery" element={<Gallery />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/experience" element={<Experience />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      {!fullscreen && <Footer />}
      <div className="curtain" ref={curtain} aria-hidden="true">
        <div className="curtain-panel curtain-panel--2" />
        <div className="curtain-panel"><span className="curtain-label" style={{ textTransform: 'capitalize' }}>{label}</span></div>
      </div>
    </AppCtx.Provider>
  )
}

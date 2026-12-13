import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import TLink, { Btn } from './TLink.jsx'
import Photo from './Photo.jsx'
import { Chevron } from './Icons.jsx'
import { developments, devPath } from '../data/developments.js'
import { gsap, prefersReduced } from '../lib/gsap.js'

const LINKS = [
  ['/', 'Home'],
  ['/developments', 'Developments'],
  ['/architecture', 'Architecture'],
  ['/lifestyle', 'Lifestyle'],
  ['/gallery', 'Gallery'],
  ['/about', 'About'],
  ['/contact', 'Contact'],
]

export default function Header() {
  const { pathname } = useLocation()
  const [scrolled, setScrolled] = useState(false)
  const [hidden, setHidden] = useState(false)
  const [dd, setDd] = useState(false)
  const [menu, setMenu] = useState(false)
  const mref = useRef(null)
  const ddTimer = useRef()
  const isActive = (p) => (p === '/' ? pathname === '/' : pathname === p || pathname.startsWith(p + '/'))

  useEffect(() => {
    let last = window.scrollY
    const on = () => {
      const y = window.scrollY
      setScrolled(y > 40)
      setHidden(y > 300 && y > last + 2 && !menu)
      if (y < last - 2) setHidden(false)
      last = y
    }
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [menu])

  useEffect(() => { setDd(false); setMenu(false) }, [pathname])

  // mobile menu animation
  useEffect(() => {
    const el = mref.current
    if (!el) return
    const reduced = prefersReduced()
    document.body.classList.toggle('is-locked', menu)
    if (menu) {
      gsap.set(el, { visibility: 'visible' })
      gsap.to(el, { clipPath: 'inset(0 0 0% 0)', duration: reduced ? 0 : 0.9, ease: 'expo.inOut' })
      gsap.fromTo(el.querySelectorAll('.mmenu-link > span, .mmenu-devs a, .mmenu-foot'), { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: reduced ? 0 : 1, ease: 'expo.out', stagger: 0.04, delay: reduced ? 0 : 0.35 })
    } else {
      gsap.to(el, { clipPath: 'inset(0 0 100% 0)', duration: reduced ? 0 : 0.7, ease: 'expo.inOut', onComplete: () => gsap.set(el, { visibility: 'hidden' }) })
    }
  }, [menu])

  useEffect(() => {
    const k = (e) => e.key === 'Escape' && (setMenu(false), setDd(false))
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])

  const openDd = () => { clearTimeout(ddTimer.current); setDd(true) }
  const closeDd = () => { ddTimer.current = setTimeout(() => setDd(false), 160) }

  return (
    <>
      <header className={`header ${scrolled ? 'is-scrolled' : ''} ${hidden ? 'is-hidden' : ''}`} data-intro="header">
        <nav className="nav nav--left" aria-label="Primary">
          <TLink to="/" className={`link-u ${isActive('/') ? 'is-active' : ''}`} aria-current={pathname === '/' ? 'page' : undefined}>Home</TLink>
          <div className={`dd ${dd ? 'is-open' : ''}`} onMouseEnter={openDd} onMouseLeave={closeDd}>
            <button className={`dd-btn link-u ${isActive('/developments') ? 'is-active' : ''}`} aria-expanded={dd} aria-haspopup="true" onClick={() => setDd((v) => !v)} onFocus={openDd}>
              Developments <Chevron />
            </button>
            <div className="dd-panel" role="menu" onFocus={openDd} onBlur={closeDd}>
              {developments.map((d) => (
                <TLink key={d.slug} to={devPath(d.slug)} className="dd-item" role="menuitem" tabIndex={dd ? 0 : -1}>
                  <Photo src={d.cover} sizes="240px" tag={false} />
                  <div className="dd-num">WORLD {d.world}</div>
                  <div className="dd-name">{d.short}</div>
                  <div className="dd-meta">{d.kind}</div>
                </TLink>
              ))}
              <div className="dd-all">
                <span>Six architectural worlds</span>
                <TLink to="/developments" className="text-link" tabIndex={dd ? 0 : -1}>All developments →</TLink>
              </div>
            </div>
          </div>
          <TLink to="/architecture" className={`link-u nav-hide-md ${isActive('/architecture') ? 'is-active' : ''}`}>Architecture</TLink>
          <TLink to="/lifestyle" className={`link-u ${isActive('/lifestyle') ? 'is-active' : ''}`}>Lifestyle</TLink>
        </nav>
        <TLink to="/" className="wordmark" aria-label="AERIS Sky Homes — home">
          <span className="wordmark-main">AERIS</span>
          <span className="wordmark-sub">SKY HOMES</span>
        </TLink>
        <nav className="nav nav--right" aria-label="Secondary">
          <TLink to="/gallery" className={`link-u ${isActive('/gallery') ? 'is-active' : ''}`}>Gallery</TLink>
          <TLink to="/about" className={`link-u nav-hide-md ${isActive('/about') ? 'is-active' : ''}`}>About</TLink>
          <TLink to="/experience" className={`link-u nav-hide-md ${isActive('/experience') ? 'is-active' : ''}`}>The Dive</TLink>
          <Btn to="/contact" variant="ghost" className="header-cta">Contact</Btn>
        </nav>
        <button className={`burger ${menu ? 'is-open' : ''}`} aria-label={menu ? 'Close menu' : 'Open menu'} aria-expanded={menu} onClick={() => setMenu((v) => !v)}>
          <span /><span />
        </button>
      </header>

      <div className="mmenu" ref={mref} aria-hidden={!menu}>
        <div className="mmenu-links">
          {[...LINKS, ['/experience', 'The Dive']].map(([to, label], i) => (
            <TLink key={to} to={to} className={`mmenu-link ${isActive(to) ? 'is-active' : ''}`} tabIndex={menu ? 0 : -1}>
              <span><small>0{i + 1}</small> {label}</span>
            </TLink>
          ))}
        </div>
        <div className="mmenu-devs">
          {developments.map((d) => (
            <TLink key={d.slug} to={devPath(d.slug)} tabIndex={menu ? 0 : -1}>{d.short}</TLink>
          ))}
        </div>
        <div className="mmenu-foot"><span>AERIS Sky Homes</span><span>Private enquiries by appointment</span></div>
      </div>
    </>
  )
}

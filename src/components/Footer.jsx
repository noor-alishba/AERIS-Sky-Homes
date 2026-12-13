import { useState } from 'react'
import TLink from './TLink.jsx'
import { developments, devPath } from '../data/developments.js'
import { config } from '../lib/config.js'

export default function Footer() {
  const [email, setEmail] = useState('')
  const [note, setNote] = useState('')
  const submit = (e) => {
    e.preventDefault()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return setNote('Please enter a valid email address.')
    if (!config.newsletterEndpoint) return setNote('Sign-up is not connected yet — nothing was sent.')
    fetch(config.newsletterEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }) })
      .then((r) => { if (!r.ok) throw new Error(); setNote('Thank you — you are on the list for private previews.'); setEmail('') })
      .catch(() => setNote('We could not sign you up just now. Please try again.'))
  }
  return (
    <footer className="footer">
      <div className="footer-top">
        <div>
          <h4>AERIS Sky Homes</h4>
          <p className="body" style={{ maxWidth: 340 }}>Residences shaped by light, from a tower on the bay to a stone villa on the hill and glass on the water.</p>
          <form className="footer-news" onSubmit={submit} noValidate>
            <label htmlFor="news" className="sr-only" style={{ position: 'absolute', left: -9999 }}>Email address</label>
            <input id="news" type="email" placeholder="Email for private previews" value={email} onChange={(e) => { setEmail(e.target.value); setNote('') }} />
            <button type="submit">Join</button>
          </form>
          <div className="footer-note" role="status">{note}</div>
        </div>
        <div>
          <h4>Developments</h4>
          <ul>{developments.map((d) => <li key={d.slug}><TLink to={devPath(d.slug)} className="link-u">{d.short}</TLink></li>)}</ul>
        </div>
        <div>
          <h4>Explore</h4>
          <ul>
            {[['/architecture', 'Architecture'], ['/lifestyle', 'Lifestyle & Amenities'], ['/gallery', 'Gallery'], ['/experience', 'The Dive'], ['/about', 'About AERIS'], ['/contact', 'Contact']].map(([to, l]) => (
              <li key={to}><TLink to={to} className="link-u">{l}</TLink></li>
            ))}
          </ul>
        </div>
        <div>
          <h4>Sales Gallery</h4>
          <ul className="muted">
            <li>{config.salesAddress || 'Address to be confirmed'}</li>
            <li>{config.salesPhone ? <a href={`tel:${config.salesPhone}`}>{config.salesPhone}</a> : 'Phone to be confirmed'}</li>
            <li>{config.salesEmail ? <a href={`mailto:${config.salesEmail}`}>{config.salesEmail}</a> : 'Email to be confirmed'}</li>
            <li><TLink to="/contact" className="link-u" style={{ color: '#fff' }}>Book a private viewing →</TLink></li>
          </ul>
        </div>
      </div>
      <div className="footer-big" aria-hidden="true">AERIS</div>
      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} AERIS Sky Homes. All rights reserved.</span>
        <span>Images: AERIS photography and architectural models. Specifications are indicative.</span>
      </div>
    </footer>
  )
}

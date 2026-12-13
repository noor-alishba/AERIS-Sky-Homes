import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { usePageMeta } from '../hooks/usePageMeta.js'
import { useReveals } from '../hooks/useReveals.js'
import { gsap, prefersReduced } from '../lib/gsap.js'
import { config } from '../lib/config.js'
import Photo from '../components/Photo.jsx'
import Split from '../components/Split.jsx'
import TLink from '../components/TLink.jsx'
import { Arrow, Chevron } from '../components/Icons.jsx'
import { useHeroIntro } from '../components/Sections.jsx'
import { developments, devBySlug } from '../data/developments.js'

const DEV_OPTS = [...developments.map((d) => ({ value: d.slug, label: d.name })), { value: 'undecided', label: 'Not sure yet — advise me' }]
const TYPE_OPTS = ['Apartment', 'Penthouse', 'Villa', 'Estate', 'Waterfront pavilion', 'Investment'].map((v) => ({ value: v, label: v }))
const BUDGET_OPTS = ['Up to €2M', '€2M – €5M', '€5M – €10M', '€10M – €20M', 'Above €20M', 'Prefer to discuss'].map((v) => ({ value: v, label: v }))

const EMPTY = { name: '', phone: '', email: '', development: '', type: '', budget: '', message: '' }

function validate(v) {
  const e = {}
  if (v.name.trim().length < 2) e.name = 'Please enter your full name.'
  const digits = v.phone.replace(/[^\d]/g, '')
  if (!/^[+()\d\s.-]+$/.test(v.phone.trim()) || digits.length < 7 || digits.length > 15) e.phone = 'Please enter a valid phone number, including country code.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email.trim())) e.email = 'Please enter a valid email address.'
  if (!v.development) e.development = 'Please choose a development.'
  if (!v.type) e.type = 'Please choose a property interest.'
  if (!v.budget) e.budget = 'Please choose a budget range.'
  if (v.message.trim().length < 10) e.message = 'Please tell us a little more (at least 10 characters).'
  return e
}

export default function Contact() {
  usePageMeta('Contact', 'Arrange a private viewing of an AERIS residence. Tell us about the development, property type and budget you have in mind.')
  const root = useRef(null)
  const hero = useRef(null)
  const formRef = useRef(null)
  const [params] = useSearchParams()
  const pre = params.get('development')
  const [v, setV] = useState({ ...EMPTY, development: devBySlug[pre] ? pre : '' })
  const [touched, setTouched] = useState({})
  const [status, setStatus] = useState('idle') // idle | sending | done | error
  const [ref, setRef] = useState('')
  useReveals(root)
  useHeroIntro(hero)
  const errors = validate(v)
  const show = (k) => touched[k] && errors[k]
  const set = (k) => (val) => setV((s) => ({ ...s, [k]: val }))
  const blur = (k) => () => setTouched((t) => ({ ...t, [k]: true }))

  const submit = async (e) => {
    e.preventDefault()
    setTouched(Object.fromEntries(Object.keys(EMPTY).map((k) => [k, true])))
    if (Object.keys(errors).length) {
      const first = formRef.current.querySelector(`[data-field="${Object.keys(errors)[0]}"] input, [data-field="${Object.keys(errors)[0]}"] textarea, [data-field="${Object.keys(errors)[0]}"] button`)
      first?.focus()
      if (!prefersReduced()) gsap.fromTo(formRef.current.querySelectorAll('.field.has-error'), { x: -8 }, { x: 0, duration: 0.6, ease: 'elastic.out(1, 0.35)' })
      return
    }
    setStatus('sending')
    const payload = { ...v, developmentName: DEV_OPTS.find((o) => o.value === v.development)?.label, submittedAt: new Date().toISOString(), source: 'aeris-website' }
    try {
      if (!config.enquiryEndpoint) {
        // No backend connected yet (see .env.example): never pretend the enquiry was delivered.
        await new Promise((res) => setTimeout(res, 600))
        setStatus('unsent')
        return
      }
      const r = await fetch(config.enquiryEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(payload) })
      if (!r.ok) throw new Error('Request failed')
      setRef('AER-' + Math.random().toString(36).slice(2, 7).toUpperCase())
      setStatus('done')
    } catch {
      setStatus('error')
    }
  }

  useEffect(() => {
    if (status !== 'done' || prefersReduced()) return
    gsap.fromTo('.success > *', { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 1, ease: 'expo.out', stagger: 0.08 })
  }, [status])

  return (
    <div ref={root} className="contact-page">
      <section className="contact" ref={hero}>
        <div className="contact-aside">
          <Photo src={33} eager sizes="(max-width: 900px) 100vw, 42vw" className="contact-img" data-hero-bg="" tag={false} />
          <div className="contact-aside-shade" />
          <div className="contact-aside-inner">
            <div className="eyebrow" data-hero="eyebrow">Private enquiries</div>
            <Split as="h1" className="h1" lines={['Arrange a', 'private viewing']} reveal="" data-hero="title" style={{ marginTop: 18 }} />
            <p className="lede" data-hero="up" style={{ marginTop: 22 }}>A residence advisor will reply personally, usually within one working day. Viewings are held at the sales gallery or on site.</p>
            <dl className="contact-details" data-hero="up">
              <div><dt>Sales gallery</dt><dd>{config.salesAddress || <em>Address to be supplied</em>}</dd></div>
              <div><dt>Telephone</dt><dd>{config.salesPhone ? <a href={`tel:${config.salesPhone}`}>{config.salesPhone}</a> : <em>Number to be supplied</em>}</dd></div>
              <div><dt>Email</dt><dd>{config.salesEmail ? <a href={`mailto:${config.salesEmail}`}>{config.salesEmail}</a> : <em>Email to be supplied</em>}</dd></div>
            </dl>
          </div>
        </div>

        <div className="contact-main">
          {status === 'unsent' ? (
            <Unsent v={v} label={DEV_OPTS.find((o) => o.value === v.development)?.label} onBack={() => setStatus('idle')} />
          ) : status === 'done' ? (
            <div className="success" role="status" aria-live="polite">
              <span className="success-mark" aria-hidden="true"><svg width="34" height="34" viewBox="0 0 34 34" fill="none"><path d="M8 17.5l6 6L26 11" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg></span>
              <div className="eyebrow">Enquiry received · {ref}</div>
              <h2 className="h1">Thank you, {v.name.split(' ')[0]}.</h2>
              <p className="lede">Your enquiry about <b style={{ color: '#fff' }}>{DEV_OPTS.find((o) => o.value === v.development)?.label}</b> is with our residence team. We will contact you at {v.email}.</p>
              <div className="hero-actions" style={{ marginTop: 30 }}>
                <TLink to="/developments" className="btn btn--solid"><span>Keep exploring</span><span className="btn-arrow"><Arrow size={12} /></span></TLink>
                <button className="btn btn--ghost" onClick={() => { setV(EMPTY); setTouched({}); setStatus('idle') }}><span>New enquiry</span><span className="btn-arrow">+</span></button>
              </div>
            </div>
          ) : (
            <form ref={formRef} className="eform" onSubmit={submit} noValidate aria-describedby="form-intro">
              <p id="form-intro" className="eyebrow eyebrow--plain" data-reveal="up">Seven questions · about two minutes</p>
              <Field n="01" k="name" label="Full name" err={show('name')}>
                <input id="f-name" autoComplete="name" value={v.name} onChange={(e) => set('name')(e.target.value)} onBlur={blur('name')} placeholder=" " aria-invalid={!!show('name')} aria-describedby={show('name') ? 'e-name' : undefined} />
              </Field>
              <Field n="02" k="phone" label="Phone number" err={show('phone')}>
                <input id="f-phone" type="tel" autoComplete="tel" value={v.phone} onChange={(e) => set('phone')(e.target.value)} onBlur={blur('phone')} placeholder=" " aria-invalid={!!show('phone')} aria-describedby={show('phone') ? 'e-phone' : undefined} />
              </Field>
              <Field n="03" k="email" label="Email address" err={show('email')}>
                <input id="f-email" type="email" autoComplete="email" value={v.email} onChange={(e) => set('email')(e.target.value)} onBlur={blur('email')} placeholder=" " aria-invalid={!!show('email')} aria-describedby={show('email') ? 'e-email' : undefined} />
              </Field>
              <Field n="04" k="development" label="Development" err={show('development')} select>
                <Select id="f-development" value={v.development} options={DEV_OPTS} onChange={set('development')} onBlur={blur('development')} invalid={!!show('development')} />
              </Field>
              <Field n="05" k="type" label="Property interest" err={show('type')} select>
                <Select id="f-type" value={v.type} options={TYPE_OPTS} onChange={set('type')} onBlur={blur('type')} invalid={!!show('type')} />
              </Field>
              <Field n="06" k="budget" label="Budget range" err={show('budget')} select>
                <Select id="f-budget" value={v.budget} options={BUDGET_OPTS} onChange={set('budget')} onBlur={blur('budget')} invalid={!!show('budget')} />
              </Field>
              <Field n="07" k="message" label="Tell us about your requirements" err={show('message')}>
                <textarea id="f-message" rows={4} value={v.message} onChange={(e) => set('message')(e.target.value)} onBlur={blur('message')} placeholder=" " aria-invalid={!!show('message')} aria-describedby={show('message') ? 'e-message' : undefined} />
              </Field>
              <div className="eform-foot" data-reveal="up">
                <p className="muted eform-legal">By sending this enquiry you agree that AERIS may contact you about it. Your details are never shared.</p>
                <button type="submit" className={`btn btn--solid eform-submit ${status === 'sending' ? 'is-sending' : ''}`} disabled={status === 'sending'} aria-live="polite">
                  <span>{status === 'sending' ? 'Sending…' : 'Send enquiry'}</span>
                  <span className="btn-arrow">{status === 'sending' ? <i className="spinner" /> : <Arrow size={12} />}</span>
                </button>
              </div>
              {status === 'error' && <p className="eform-error" role="alert">We could not send your enquiry just now. Please try again in a moment.</p>}
            </form>
          )}
        </div>
      </section>
    </div>
  )
}

function Unsent({ v, label, onBack }) {
  const [copied, setCopied] = useState(false)
  const text = `AERIS enquiry\nName: ${v.name}\nPhone: ${v.phone}\nEmail: ${v.email}\nDevelopment: ${label}\nProperty interest: ${v.type}\nBudget: ${v.budget}\n\n${v.message}`
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setCopied(true) } catch { setCopied(false) }
  }
  return (
    <div className="success unsent" role="status" aria-live="polite">
      <div className="eyebrow">Not sent</div>
      <h2 className="h1">Online enquiries are not connected yet.</h2>
      <p className="lede">Your details are complete, but this website has no enquiry service connected, so nothing has been sent. {config.salesEmail ? 'You can send the same details by email instead.' : 'Please keep a copy of your enquiry; the sales team’s contact details will be published here.'}</p>
      <pre className="unsent-copy">{text}</pre>
      <div className="hero-actions">
        <button className="btn btn--solid" onClick={copy}><span>{copied ? 'Copied' : 'Copy my enquiry'}</span><span className="btn-arrow">⧉</span></button>
        {config.salesEmail && <a className="btn btn--ghost" href={`mailto:${config.salesEmail}?subject=${encodeURIComponent('AERIS enquiry — ' + label)}&body=${encodeURIComponent(text)}`}><span>Send by email</span><span className="btn-arrow">→</span></a>}
        <button className="btn btn--ghost" onClick={onBack}><span>Edit enquiry</span><span className="btn-arrow">←</span></button>
      </div>
    </div>
  )
}

function Field({ n, k, label, err, children, select }) {
  return (
    <div className={`field ${err ? 'has-error' : ''} ${select ? 'field--select' : ''}`} data-field={k} data-reveal="up">
      <span className="field-n num">{n}</span>
      <div className="field-box">
        {children}
        <label htmlFor={`f-${k}`} className="field-label">{label}</label>
        <span className="field-line" aria-hidden="true" />
      </div>
      <p className="field-err" id={`e-${k}`} role={err ? 'alert' : undefined}>{err || ''}</p>
    </div>
  )
}

/** Accessible custom select (button + listbox) with keyboard support. */
function Select({ id, value, options, onChange, onBlur, invalid }) {
  const [open, setOpen] = useState(false)
  const [hi, setHi] = useState(Math.max(0, options.findIndex((o) => o.value === value)))
  const box = useRef(null)
  const list = useRef(null)
  const sel = options.find((o) => o.value === value)
  const blurRef = useRef(onBlur)
  blurRef.current = onBlur
  useEffect(() => {
    if (!open) return
    const off = (e) => { if (!box.current?.contains(e.target)) { setOpen(false); blurRef.current() } }
    document.addEventListener('pointerdown', off)
    if (list.current && !prefersReduced()) gsap.fromTo(list.current, { opacity: 0, y: -8, clipPath: 'inset(0 0 100% 0)' }, { opacity: 1, y: 0, clipPath: 'inset(0 0 0% 0)', duration: 0.5, ease: 'expo.out' })
    return () => document.removeEventListener('pointerdown', off)
  }, [open])
  const pick = (i) => { onChange(options[i].value); setHi(i); setOpen(false); onBlur() }
  const key = (e) => {
    if (['ArrowDown', 'ArrowUp'].includes(e.key)) {
      e.preventDefault()
      if (!open) return setOpen(true)
      setHi((h) => (h + (e.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length)
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      open ? pick(hi) : setOpen(true)
    } else if (e.key === 'Escape') setOpen(false)
    else if (e.key === 'Tab' && open) setOpen(false)
  }
  return (
    <div className={`sel ${open ? 'is-open' : ''} ${sel ? 'has-value' : ''}`} ref={box}>
      <button type="button" id={id} className="sel-btn" aria-haspopup="listbox" aria-expanded={open} aria-invalid={invalid} aria-activedescendant={open ? `${id}-o${hi}` : undefined} onClick={() => setOpen((o) => !o)} onKeyDown={key}>
        <span className="sel-val">{sel ? sel.label : ' '}</span>
        <Chevron />
      </button>
      {open && (
        <ul className="sel-list" role="listbox" ref={list} aria-labelledby={id}>
          {options.map((o, i) => (
            <li key={o.value} id={`${id}-o${i}`} role="option" aria-selected={o.value === value} className={`${i === hi ? 'is-hi' : ''} ${o.value === value ? 'is-sel' : ''}`} onMouseEnter={() => setHi(i)} onClick={() => pick(i)}>
              {o.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

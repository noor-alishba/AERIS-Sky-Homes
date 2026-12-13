import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { gsap, ScrollTrigger, prefersReduced } from '../lib/gsap.js'
import { useApp } from '../lib/app.jsx'
import { hasWebGL } from '../lib/webgl.js'
import { PhotoScene, ATMOSPHERES } from '../three/PhotoScene.js'
import Photo from './Photo.jsx'
import TLink from './TLink.jsx'
import { Arrow, Drag } from './Icons.jsx'

const WATER = { 1: [0.59, 1.0, 0.0], 2: [0.675, 1.0, 0.0], 3: [0.835, 1.0, 0.0], 6: [0.735, 0.24, 1.05] }

/* ------------------------------------------------------------------------- */
/* Generic canvas: creates a PhotoScene, runs `setup`, renders hotspot pins.  */
/* ------------------------------------------------------------------------- */
export function PhotoCanvas({ setup, deps = [], fallback, atmosphere = 'golden', drag = false, start = true, className = '', label, fov, onScene, children }) {
  const canvas = useRef(null)
  const sceneRef = useRef(null)
  const pins = useRef({})
  const [ok, setOk] = useState(true)
  const [ready, setReady] = useState(false)
  const [spots, setSpots] = useState([])
  const [open, setOpen] = useState(null)

  useEffect(() => {
    if (!start) return
    if (!hasWebGL()) { setOk(false); return }
    let S
    let ctrl
    try {
      S = new PhotoScene(canvas.current, { atmosphere, drag, fov })
    } catch {
      setOk(false)
      return
    }
    sceneRef.current = S
    ctrl = setup(S) || {}
    setSpots(S.hotspots.map((h) => ({ id: h.id, label: h.label, text: h.text })))
    S.onHotspots = (list) => {
      for (const h of list) {
        const el = pins.current[h.id]
        if (!el) continue
        el.style.transform = `translate3d(${h.x}px, ${h.y}px, 0)`
        el.classList.toggle('is-off', !h.visible)
        el.classList.toggle('flip', h.x > S.size.w * 0.62)
      }
    }
    const t = setInterval(() => {
      if (S.items.length && S.items.every((it) => it.planes[0].userData.loaded)) { setReady(true); clearInterval(t) }
    }, 80)
    S.start()
    onScene?.(S, ctrl)
    return () => {
      clearInterval(t)
      ctrl.dispose?.()
      S.dispose()
      sceneRef.current = null
      setReady(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [start, ...deps])

  return (
    <div className={`p3d ${ready ? 'is-ready' : ''} ${className}`}>
      {fallback != null && (!ok || !ready) && (
        <div className="p3d-fallback"><Photo src={fallback} eager tag={false} style={{ position: 'absolute', inset: 0 }} /></div>
      )}
      {ok && <canvas ref={canvas} className="p3d-canvas" role="img" aria-label={label || 'Three-dimensional view built from AERIS photography'} />}
      {ok && spots.map((h) => (
        <div key={h.id} className={`hotspot is-off ${open === h.id ? 'is-open' : ''}`} ref={(el) => (pins.current[h.id] = el)}>
          <button className="hotspot-dot" aria-label={`${h.label}: ${h.text}`} aria-expanded={open === h.id} onClick={() => setOpen(open === h.id ? null : h.id)} />
          <div className="hotspot-card" aria-hidden={open !== h.id}><b>{h.label}</b><span>{h.text}</span></div>
        </div>
      ))}
      <div className="p3d-grain" aria-hidden="true" />
      {children}
    </div>
  )
}

function placeCamera(S, item, p) {
  if (item.type === 'chain') item.setP(Math.max(0, Math.min(item.planes.length - 1, p)))
  const pos = item.worldPoint(p)
  const look = item.worldLook(p)
  S.rig.x = pos.x; S.rig.y = pos.y; S.rig.z = pos.z
  S.rig.lx = look.x; S.rig.ly = look.y; S.rig.lz = look.z
}

/* ------------------------------------------------------------------------- */
/* Hero: cinematic fly-in on load, scroll carries the camera further in.      */
/* ------------------------------------------------------------------------- */
export function HeroFlight({ chain, stock, from = 0, to = 1, scrollTo, atmosphere = 'golden', fallback, triggerRef, delay = 0.2, duration = 6.5, label }) {
  const { loaded } = useApp()
  const setup = (S) => {
    const reduced = prefersReduced()
    const state = { p: reduced ? to : from, s: 0 }
    let item
    if (chain) item = S.addChain(chain, { water: WATER })
    else item = S.addPhoto(stock, { dist: 10, depth: 0.16 })
    const tweens = []
    if (!reduced) {
      S.rig.fov = 54
      tweens.push(gsap.to(S.rig, { fov: 42, duration: duration * 0.9, ease: 'power3.out', delay }))
      tweens.push(gsap.fromTo(S.rig, { roll: -0.035 }, { roll: 0, duration: duration, ease: 'power2.out', delay }))
      tweens.push(gsap.to(state, { p: to, duration, ease: 'power3.inOut', delay }))
    }
    const end = scrollTo ?? to
    let st
    if (triggerRef?.current && !reduced) {
      st = ScrollTrigger.create({ trigger: triggerRef.current, start: 'top top', end: 'bottom top', scrub: true, onUpdate: (self) => { state.s = self.progress } })
    }
    S.onFrame = () => {
      const p = state.p + state.s * (end - to)
      if (item.type === 'chain') { item.sharpenAround(p); placeCamera(S, item, Math.max(0, p)) }
      else placeCamera(S, item, p)
    }
    return { dispose: () => { tweens.forEach((t) => t.kill()); st?.kill() } }
  }
  return <PhotoCanvas setup={setup} start={loaded} atmosphere={atmosphere} fallback={fallback} className="p3d--hero" label={label} />
}

/* ------------------------------------------------------------------------- */
/* Scroll flight: a tall section with a sticky 3D stage; scrolling moves the  */
/* camera through a chain of nested pictures or a sequence of photographs.    */
/* ------------------------------------------------------------------------- */
export function ScrollFlight({ chain, stack, captions, atmosphere = 'golden', title, eyebrow, vh = 40, maxHold = 220, id, readout }) {
  const { loaded } = useApp()
  const wrap = useRef(null)
  const capRef = useRef(null)
  const railRef = useRef(null)
  const readRef = useRef(null)
  const [active, setActive] = useState(0)
  const count = chain ? chain.length : stack.length
  const last = count - 1

  const setup = (S) => {
    const state = { t: 0 }
    let item
    const stackItems = []
    const L = 14
    if (chain) item = S.addChain(chain, { water: WATER })
    else {
      stack.forEach((ref, i) => {
        const it = S.addPhoto(ref, { position: [i % 2 ? 1.4 : -1.4, 0, -i * L], rotationY: i % 2 ? -0.05 : 0.05, dist: 10, depth: 0.16, edge: 0.02 })
        stackItems.push(it)
      })
    }
    const st = ScrollTrigger.create({
      trigger: wrap.current, start: 'top top', end: 'bottom bottom', scrub: prefersReduced() ? true : 0.3,
      onUpdate: (self) => {
        state.t = self.progress * last
        const a = Math.min(last, Math.round(state.t))
        setActive((x) => (x === a ? x : a))
        if (railRef.current) railRef.current.style.transform = `scaleY(${self.progress})`
      },
    })
    S.onFrame = () => {
      const t = state.t
      if (chain) {
        item.sharpenAround(t)
        placeCamera(S, item, t)
      } else {
        const i = Math.min(last, Math.floor(t))
        const f = t - i
        const a = stackItems[i]
        const b = stackItems[Math.min(last, i + 1)]
        // camera eases from station i to station i+1, passing through the photograph in between
        const e = f * f * (3 - 2 * f)
        const pa = a.worldPoint(0)
        const pb = b.worldPoint(0)
        const la = a.worldLook(0)
        const lb = b.worldLook(0)
        S.rig.x = pa.x + (pb.x - pa.x) * e
        S.rig.y = pa.y + (pb.y - pa.y) * e + Math.sin(f * Math.PI) * 1.2
        S.rig.z = pa.z + (pb.z - pa.z) * e
        S.rig.lx = la.x + (lb.x - la.x) * e
        S.rig.ly = la.y + (lb.y - la.y) * e
        S.rig.lz = la.z + (lb.z - la.z) * e
        S.rig.roll = Math.sin(f * Math.PI) * (i % 2 ? 0.025 : -0.025)
        stackItems.forEach((it, k) => {
          const d = t - k
          const o = d < -1.6 ? 0 : d < -0.6 ? (d + 1.6) : d < 0.5 ? 1 : 1 - Math.min(1, (d - 0.5) / 0.2)
          S.setItemOpacity(it, Math.max(0, Math.min(1, o)))
          if (Math.abs(d) < 1.2) S.sharpen(it.planes[0])
        })
      }
      if (readout && readRef.current) {
        const i = Math.min(last, Math.floor(t))
        const f = t - i
        const v = readout[i] + ((readout[Math.min(last, i + 1)] ?? readout[i]) - readout[i]) * f
        readRef.current.textContent = Math.round(v)
      }
    }
    return { dispose: () => st.kill() }
  }

  useEffect(() => {
    if (!capRef.current || prefersReduced()) return
    const els = capRef.current.querySelectorAll(`[data-cap="${active}"] > *`)
    gsap.fromTo(els, { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, ease: 'expo.out', stagger: 0.06, overwrite: true })
  }, [active])

  return (
    <section className="sflight" ref={wrap} id={id} style={{ height: `${Math.min((count - 1) * vh, maxHold) + 100}vh` }}>
      <div className="sflight-sticky">
        <PhotoCanvas setup={setup} start={loaded} atmosphere={atmosphere} fallback={chain ? chain[0] : stack[0]} className="p3d--fill" label={title} />
        <div className="sflight-shade" />
        <div className="sflight-head">
          {eyebrow && <div className="eyebrow">{eyebrow}</div>}
          {title && <h2 className="h3 sflight-title">{title}</h2>}
        </div>
        <div className="sflight-caps" ref={capRef} aria-live="polite">
          {captions.map((c, i) => (
            <div key={i} data-cap={i} className={`sflight-cap ${i === active ? 'is-on' : ''}`} aria-hidden={i !== active}>
              <span className="sflight-n num">{String(i + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}</span>
              <h3 className="h2">{c.title}</h3>
              {c.text && <p className="body">{c.text}</p>}
            </div>
          ))}
        </div>
        {readout && <div className="sflight-read"><b className="num"><span ref={readRef}>{readout[0]}</span><small>m</small></b><span>above sea level</span></div>}
        <div className="sflight-rail" aria-hidden="true"><i ref={railRef} /></div>
        <ol className="sflight-dots" aria-hidden="true">{captions.map((c, i) => <li key={i} className={i === active ? 'is-on' : ''} />)}</ol>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------------- */
/* Development explorer: every development is a place in one 3D world. Picking */
/* one flies the camera out of the current scene, across, and into the next. */
/* ------------------------------------------------------------------------- */
export function DevExplorer({ items, height = '90vh', title, initial = 0, single = false }) {
  const { loaded } = useApp()
  const [cur, setCur] = useState(initial)
  const ctrl = useRef(null)
  const capRef = useRef(null)
  const curRef = useRef(initial)

  const setup = (S) => {
    const reduced = prefersReduced()
    const stations = items.map((it, i) => {
      const pos = [i * 78, (i % 2) * 6 - 3, (i % 3) * -22]
      const rot = (i % 2 ? -1 : 1) * 0.12
      const node = it.chain
        ? S.addChain(it.chain, { position: pos, rotationY: rot, water: WATER, edge: 0.035, big: i === initial, feather: 0.06 })
        : S.addPhoto(it.stock, { position: pos, rotationY: rot, dist: 10, depth: 0.16, edge: 0.03, big: i === initial })
      ;(it.hotspots || []).forEach((h, k) => S.addHotspot(node, h.plane || 0, h.u, h.v, { id: `${i}-${k}`, label: h.label, text: h.text, when: () => curRef.current === i && !state.moving }))
      return node
    })
    const state = { from: initial, to: initial, u: 1, inner: 0, b: 0, moving: false }
    S.setAtmosphere(ATMOSPHERES[items[initial].atmosphere || 'golden'])
    const view = (i, inner) => {
      const n = stations[i]
      if (n.type === 'chain') { n.setP(inner); return { pos: n.worldPoint(inner), look: n.worldLook(inner) } }
      const p = inner * 0.6
      return { pos: n.worldPoint(p), look: n.worldLook(p) }
    }
    const back = (i) => {
      const n = stations[i]
      return new THREE.Vector3(0, 0, 1).applyQuaternion(n.group.quaternion)
    }
    const bez = (a, b, c, d, t) => {
      const it = 1 - t
      return a.clone().multiplyScalar(it * it * it).add(b.clone().multiplyScalar(3 * it * it * t)).add(c.clone().multiplyScalar(3 * it * t * t)).add(d.clone().multiplyScalar(t * t * t))
    }
    let tl
    S.onFrame = () => {
      if (state.u >= 1 || state.from === state.to) {
        const v = view(state.to, state.inner + state.b)
        S.rig.x = v.pos.x; S.rig.y = v.pos.y; S.rig.z = v.pos.z
        S.rig.lx = v.look.x; S.rig.ly = v.look.y; S.rig.lz = v.look.z
        return
      }
      const a = view(state.from, state.inner)
      const b = view(state.to, 0)
      const P1 = a.pos.clone().addScaledVector(back(state.from), 34).add(new THREE.Vector3(0, 7, 0))
      const P2 = b.pos.clone().addScaledVector(back(state.to), 34).add(new THREE.Vector3(0, 7, 0))
      const t = state.u
      const pos = bez(a.pos, P1, P2, b.pos, t)
      const L1 = a.look.clone().add(new THREE.Vector3(0, 2, 0))
      const L2 = b.look.clone().add(new THREE.Vector3(0, 2, 0))
      const look = bez(a.look, L1, L2, b.look, Math.min(1, t * 1.15))
      S.rig.x = pos.x; S.rig.y = pos.y; S.rig.z = pos.z
      S.rig.lx = look.x; S.rig.ly = look.y; S.rig.lz = look.z
      S.rig.roll = Math.sin(t * Math.PI) * (state.to > state.from ? -0.05 : 0.05)
    }
    const go = (i) => {
      if (i === state.to && state.u >= 1) return
      tl?.kill()
      const n = stations[i]
      n.planes.forEach((m) => S.sharpen(m))
      state.from = state.u >= 1 ? state.to : state.from
      state.to = i
      curRef.current = i
      const target = S.atmTarget(ATMOSPHERES[items[i].atmosphere || 'golden'])
      if (reduced) { state.u = 1; state.inner = 0; Object.assign(S.atm, target); return }
      state.u = 0
      state.moving = true
      tl = gsap.timeline({ onComplete: () => { state.moving = false } })
      tl.to(S.rig, { fov: 52, duration: 1.1, ease: 'power2.in' }, 0)
        .to(state, { inner: 0, duration: 1.2, ease: 'power2.inOut' }, 0)
        .to(state, { u: 1, duration: 2.6, ease: 'power3.inOut' }, 0)
        .to(S.atm, { ...target, duration: 2.2, ease: 'power2.inOut' }, 0.3)
        .to(S.rig, { fov: 42, duration: 1.5, ease: 'power3.out' }, 1.1)
        .fromTo(state, { inner: 0 }, { inner: 0.32, duration: 1.6, ease: 'power2.out', immediateRender: false }, 2.4)
        .to(S.rig, { roll: 0, duration: 0.6 }, 2.4)
    }
    const step = (d) => {
      const n = stations[state.to]
      if (n.type !== 'chain' && d > 0 && state.inner >= 0.6) return
      const max = n.type === 'chain' ? n.planes.length - 1 - 0.2 : 0.8
      gsap.to(state, { inner: Math.max(0, Math.min(max, state.inner + d)), duration: 1.6, ease: 'power3.inOut', onUpdate: () => n.type === 'chain' && n.sharpenAround(state.inner) })
    }
    // ambient: slow breathing push-in while idle
    const breathe = reduced ? null : gsap.to(state, { b: 0.14, duration: 7, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 1 })
    ctrl.current = { go, step }
    return { dispose: () => { tl?.kill(); breathe?.kill() } }
  }

  const select = (i) => {
    setCur(i)
    ctrl.current?.go(i)
  }

  useLayoutEffect(() => {
    if (!capRef.current || prefersReduced()) return
    gsap.fromTo(capRef.current.children, { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, delay: 1.6, ease: 'expo.out', stagger: 0.06, overwrite: true })
  }, [cur])

  const it = items[cur]
  return (
    <div className="dx" style={{ height }}>
      <PhotoCanvas setup={setup} start={loaded} atmosphere={items[initial].atmosphere} drag fallback={it.chain ? it.chain[0] : it.stock} className="p3d--fill" label={`${it.label}: interactive scene`} />
      {!single && (
        <div className="dx-top">
          {title && <div className="eyebrow">{title}</div>}
          <div className="ws-tabs" role="tablist" aria-label="Developments">
            {items.map((x, k) => (
              <button key={x.label} role="tab" aria-selected={k === cur} className={k === cur ? 'is-on' : ''} onClick={() => select(k)}>
                <small>{x.num}</small>{x.label}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="dx-caption" ref={capRef} key={cur}>
        <span className="dx-k">{it.kind}</span>
        <b>{it.label}</b>
        <span className="dx-t">{it.caption}</span>
        {it.illustrative && <span className="dx-ill">Illustrative photography</span>}
        {it.to && <TLink to={it.to} className="text-link">Open the development <Arrow /></TLink>}
      </div>
      <div className="world-hint"><Drag /> Drag to look around</div>
      <div className="world-ui">
        <button aria-label="Step back" onClick={() => ctrl.current?.step(-0.6)}><svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M3 8h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg></button>
        <button aria-label="Step closer" onClick={() => ctrl.current?.step(0.6)}><svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg></button>
        {!single && <button aria-label="Next development" onClick={() => select((cur + 1) % items.length)}><Arrow /></button>}
      </div>
    </div>
  )
}

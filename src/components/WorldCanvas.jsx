import { useEffect, useRef, useState } from 'react'
import Photo from './Photo.jsx'
import { Rotate, Drag } from './Icons.jsx'
import { hasWebGL } from '../lib/webgl.js'

/**
 * Live Three.js architectural world. Falls back to a still image when WebGL is unavailable.
 * The Three.js bundle is loaded on demand so pages without 3D stay light.
 */
export default function WorldCanvas({ shiftX, radiusScale, variant, fallback, interactive = false, hotspots = false, intro = true, start = true, onStage, className = '', hint, introDur }) {
  const wrap = useRef(null)
  const canvas = useRef(null)
  const stageRef = useRef(null)
  const [ok, setOk] = useState(true)
  const [ready, setReady] = useState(false)
  const [spots, setSpots] = useState([])
  const [open, setOpen] = useState(null)
  const spotEls = useRef({})
  const [meta, setMeta] = useState([])

  useEffect(() => {
    if (!start) return
    if (!hasWebGL()) { setOk(false); return }
    let disposed = false
    import('../three/Stage.js').then(({ Stage }) => {
      if (disposed || !canvas.current) return
      try {
        const st = new Stage(canvas.current, variant, { interactive, intro, introDur, shiftX, radiusScale })
        stageRef.current = st
        if (hotspots) {
          setMeta(st.hotspots)
          st.onHotspots = (list) => {
            for (const h of list) {
              const el = spotEls.current[h.id]
              if (!el) continue
              el.style.setProperty('--x', `${h.x}px`)
              el.style.setProperty('--y', `${h.y}px`)
              el.classList.toggle('is-off', !h.visible)
              el.classList.toggle('flip', h.x > (st.size?.w || 0) * 0.62)
            }
          }
        }
        st.start()
        setReady(true)
        onStage?.(st)
      } catch (e) {
        setOk(false)
      }
    }).catch(() => setOk(false))
    return () => {
      disposed = true
      stageRef.current?.dispose()
      stageRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [variant, start])

  useEffect(() => { setSpots(meta) }, [meta])

  return (
    <div className={`world ${className}`} ref={wrap}>
      {(!ok || !ready) && fallback != null && (
        <div className="world-fallback" style={{ opacity: ok && ready ? 0 : 1 }}>
          <Photo src={fallback} eager tag={ok ? false : 'Still image · 3D unavailable'} style={{ position: 'absolute', inset: 0 }} />
        </div>
      )}
      {ok && <canvas ref={canvas} aria-label={`Interactive 3D model: ${variant}`} role="img" />}
      {ok && hotspots && spots.map((h) => (
        <div key={h.id} className={`hotspot is-off ${open === h.id ? 'is-open' : ''}`} ref={(el) => (spotEls.current[h.id] = el)}>
          <button className="hotspot-dot" aria-label={`${h.label}: ${h.text}`} aria-expanded={open === h.id} onClick={() => setOpen(open === h.id ? null : h.id)} />
          <div className="hotspot-card" aria-hidden={open !== h.id}><b>{h.label}</b><span>{h.text}</span></div>
        </div>
      ))}
      {ok && interactive && (
        <>
          <div className="world-hint"><Drag /> {hint || 'Drag to rotate'}</div>
          <div className="world-ui">
            <button aria-label="Rotate left" onClick={() => stageRef.current?.rotateBy(0.5)}><svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M10 3L5 8l5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg></button>
            <button aria-label="Reset view" onClick={() => stageRef.current?.resetView()}><Rotate /></button>
            <button aria-label="Rotate right" onClick={() => stageRef.current?.rotateBy(-0.5)}><svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M6 3l5 5-5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg></button>
          </div>
        </>
      )}
    </div>
  )
}

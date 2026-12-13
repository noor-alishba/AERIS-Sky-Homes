import * as THREE from 'three'
import { makeSky, envFromSky, disposeObject } from './common.js'
import { WORLDS } from './worlds.js'

const isMobile = () => typeof window !== 'undefined' && (window.matchMedia('(max-width: 760px)').matches || /Mobi|Android/i.test(navigator.userAgent))

/**
 * A self-contained Three.js stage for one architectural world.
 * Camera is an orbit rig (target, radius, azimuth, elevation) that the page can drive:
 *   - intro fly-in, idle drift, pointer parallax, drag-to-rotate, scroll-driven zoom (setZoom)
 */
export class Stage {
  constructor(canvas, variant, opts = {}) {
    this.canvas = canvas
    this.opts = { interactive: false, intro: true, autoRotate: 0.02, parallax: 1, preserve: false, ...opts }
    this.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const mobile = isMobile()
    this.quality = opts.quality ?? (mobile ? 0.55 : 1)
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: !mobile, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!this.opts.preserve })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, opts.maxDpr ?? (mobile ? 1.3 : 1.75)))
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.shadowMap.enabled = this.quality > 0.6
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    this.renderer = renderer

    const world = (WORLDS[variant] || WORLDS.tower)({ quality: this.quality })
    this.world = world
    const a = world.atmosphere
    const scene = new THREE.Scene()
    this.scene = scene
    const sky = makeSky({ top: a.top, mid: a.mid, horizon: a.horizon, ground: a.fog, sunDir: a.sun, sunColor: a.sunColor })
    scene.add(sky)
    scene.environment = envFromSky(renderer, sky)
    scene.fog = new THREE.FogExp2(a.fog, a.fogDensity)
    renderer.toneMappingExposure = a.exposure
    const hemi = new THREE.HemisphereLight(a.hemi[0], a.hemi[1], a.hemi[2])
    scene.add(hemi)
    const sun = new THREE.DirectionalLight(a.sunColor, a.sunInt)
    const c = world.camera
    const tgt = new THREE.Vector3(...c.target)
    sun.position.copy(tgt).add(a.sun.clone().normalize().multiplyScalar(160))
    sun.target.position.copy(tgt)
    sun.castShadow = renderer.shadowMap.enabled
    sun.shadow.mapSize.set(2048, 2048)
    const sc = sun.shadow.camera
    sc.left = sc.bottom = -90
    sc.right = sc.top = 90
    sc.near = 10
    sc.far = 400
    sun.shadow.bias = -0.0004
    sun.shadow.normalBias = 0.04
    scene.add(sun, sun.target)
    scene.add(world.root)

    this.camera = new THREE.PerspectiveCamera(c.fov, 1, 0.5, 2000)
    this.rig = {
      target: tgt.clone(),
      baseTarget: tgt.clone(),
      radius: c.radius * (opts.radiusScale || 1),
      baseRadius: c.radius * (opts.radiusScale || 1),
      az: c.azimuth,
      baseAz: c.azimuth,
      el: c.elevation,
      baseEl: c.elevation,
      minEl: c.minEl ?? 0,
      maxEl: c.maxEl ?? 0.8,
    }
    this.view = { az: c.azimuth, el: c.elevation, radius: c.radius * (opts.radiusScale || 1) * (this.opts.intro && !this.reduced ? 2.3 : 1), lift: this.opts.intro && !this.reduced ? 1 : 0 }
    this.pointer = { x: 0, y: 0, sx: 0, sy: 0 }
    this.drag = { active: false, x: 0, y: 0, vx: 0, vy: 0, userAz: 0, userEl: 0 }
    this.zoom = 0 // 0..1 scroll-driven dolly
    this.introT = this.opts.intro && !this.reduced ? 0 : 1
    this.introDur = opts.introDur ?? 3.6
    this.running = false
    this.visible = true
    this.clock = new THREE.Clock()
    this.hotspots = (world.hotspots || []).map((h) => ({ ...h, v: new THREE.Vector3(...h.pos) }))
    this.onHotspots = null

    this._resize = this.resize.bind(this)
    this._loop = this.loop.bind(this)
    this._onMove = (e) => {
      const r = this.canvas.getBoundingClientRect()
      this.pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1
      this.pointer.y = ((e.clientY - r.top) / r.height) * 2 - 1
      if (this.drag.active) {
        const dx = e.clientX - this.drag.x
        const dy = e.clientY - this.drag.y
        this.drag.x = e.clientX
        this.drag.y = e.clientY
        this.drag.vx = -dx * 0.005
        this.drag.vy = dy * 0.003
        this.drag.userAz += this.drag.vx
        this.drag.userEl = THREE.MathUtils.clamp(this.drag.userEl + this.drag.vy, this.rig.minEl - this.rig.baseEl, this.rig.maxEl - this.rig.baseEl)
      }
    }
    this._onDown = (e) => {
      if (!this.opts.interactive) return
      this.drag.active = true
      this.drag.x = e.clientX
      this.drag.y = e.clientY
      this.canvas.setPointerCapture?.(e.pointerId)
      this.canvas.style.cursor = 'grabbing'
    }
    this._onUp = () => {
      this.drag.active = false
      if (this.opts.interactive) this.canvas.style.cursor = 'grab'
    }
    window.addEventListener('resize', this._resize)
    window.addEventListener('pointermove', this._onMove, { passive: true })
    canvas.addEventListener('pointerdown', this._onDown)
    window.addEventListener('pointerup', this._onUp)
    if (this.opts.interactive) {
      canvas.style.cursor = 'grab'
      canvas.style.touchAction = 'pan-y'
    }
    this.io = new IntersectionObserver(([en]) => {
      this.visible = en.isIntersecting
      if (this.visible) this.start()
    }, { rootMargin: '100px' })
    this.io.observe(canvas)
    this._vis = () => (document.hidden ? this.stop() : this.visible && this.start())
    document.addEventListener('visibilitychange', this._vis)
    this.resize()
  }

  resize() {
    const r = this.canvas.parentElement?.getBoundingClientRect() || { width: innerWidth, height: innerHeight }
    const w = Math.max(1, Math.round(r.width))
    const h = Math.max(1, Math.round(r.height))
    this.renderer.setSize(w, h, false)
    this.camera.aspect = w / h
    // keep the subject framed on tall screens
    this.portrait = h > w
    this.camera.fov = this.world.camera.fov * (this.portrait ? 1.45 : 1)
    const shift = this.portrait ? 0 : (this.opts.shiftX || 0)
    if (shift) this.camera.setViewOffset(w, h, -w * shift, 0, w, h)
    else this.camera.clearViewOffset()
    this.camera.updateProjectionMatrix()
    this.size = { w, h }
    if (!this.running) this.renderOnce()
  }

  setZoom(p) { this.zoom = p }
  rotateBy(da) { this.drag.userAz += da }
  resetView() { this.drag.userAz = 0; this.drag.userEl = 0 }

  start() {
    if (this.running || document.hidden) return
    this.running = true
    this.clock.getDelta()
    this.raf = requestAnimationFrame(this._loop)
  }
  stop() {
    this.running = false
    cancelAnimationFrame(this.raf)
  }

  update(dt, t) {
    const rig = this.rig
    const v = this.view
    // intro
    if (this.introT < 1) {
      this.introT = Math.min(1, this.introT + dt / this.introDur)
    }
    const e = 1 - Math.pow(1 - this.introT, 4)
    const idle = this.reduced ? 0 : Math.sin(t * 0.08) * 0.12
    // inertia after drag
    if (!this.drag.active) {
      this.drag.vx *= 0.93
      this.drag.userAz += this.drag.vx * 0.6
      this.drag.vx = Math.abs(this.drag.vx) < 1e-5 ? 0 : this.drag.vx
    }
    const ps = this.reduced ? 0 : this.opts.parallax
    this.pointer.sx += (this.pointer.x - this.pointer.sx) * Math.min(1, dt * 2.5)
    this.pointer.sy += (this.pointer.y - this.pointer.sy) * Math.min(1, dt * 2.5)
    const introAz = (1 - e) * -0.9
    const tAz = rig.baseAz + idle + this.drag.userAz + introAz + this.pointer.sx * 0.06 * ps
    const tEl = THREE.MathUtils.clamp(rig.baseEl + this.drag.userEl + (1 - e) * 0.35 - this.pointer.sy * 0.03 * ps, rig.minEl - 0.1, rig.maxEl + 0.4)
    const tR = rig.baseRadius * (1 + (1 - e) * 1.3) * (1 - this.zoom * 0.42)
    const k = Math.min(1, dt * 3.2)
    v.az += (tAz - v.az) * (this.introT < 1 ? 1 : k)
    v.el += (tEl - v.el) * (this.introT < 1 ? 1 : k)
    v.radius += (tR - v.radius) * (this.introT < 1 ? 1 : k)
    const tgt = rig.target.copy(rig.baseTarget)
    tgt.y += this.zoom * rig.baseRadius * 0.08 - (1 - e) * rig.baseRadius * 0.08
    const cam = this.camera
    cam.position.set(
      tgt.x + Math.sin(v.az) * Math.cos(v.el) * v.radius,
      tgt.y + Math.sin(v.el) * v.radius,
      tgt.z + Math.cos(v.az) * Math.cos(v.el) * v.radius,
    )
    // subtle floating camera
    if (!this.reduced) cam.position.y += Math.sin(t * 0.5) * 0.12
    cam.lookAt(tgt)
    this.world.tick?.(this.reduced ? 0 : t)
  }

  projectHotspots() {
    if (!this.onHotspots || !this.hotspots.length) return
    const { w, h } = this.size
    const out = this.hotspots.map((hs) => {
      const p = hs.v.clone().project(this.camera)
      return { id: hs.id, x: (p.x * 0.5 + 0.5) * w, y: (-p.y * 0.5 + 0.5) * h, visible: p.z < 1 && Math.abs(p.x) < 0.95 && Math.abs(p.y) < 0.92 }
    })
    this.onHotspots(out)
  }

  renderOnce(t = 0) {
    this.update(0.016, t)
    this.renderer.render(this.scene, this.camera)
    this.projectHotspots()
  }

  loop() {
    if (!this.running) return
    if (!this.visible) {
      this.running = false
      return
    }
    const dt = Math.min(0.05, this.clock.getDelta())
    const t = this.clock.elapsedTime
    this.update(dt, t)
    this.renderer.render(this.scene, this.camera)
    this.projectHotspots()
    this.raf = requestAnimationFrame(this._loop)
  }

  dispose() {
    this.stop()
    this.io.disconnect()
    window.removeEventListener('resize', this._resize)
    window.removeEventListener('pointermove', this._onMove)
    window.removeEventListener('pointerup', this._onUp)
    document.removeEventListener('visibilitychange', this._vis)
    this.canvas.removeEventListener('pointerdown', this._onDown)
    disposeObject(this.scene)
    this.scene.environment?.dispose()
    this.renderer.dispose()
    this.renderer.forceContextLoss?.()
  }
}

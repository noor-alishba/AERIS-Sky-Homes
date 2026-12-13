import * as THREE from 'three'
import { imgUrl } from '../data/images.js'

/*
 * PhotoScene — a real-time 3D stage built from AERIS architectural photography.
 *
 * Photographs are placed as planes in 3D space and seen through a perspective camera:
 *  - chains:  the AERIS pictures nest (picture k holds picture k+1 at half size in its middle). Each
 *             picture sits deeper in space than the one before it, with its middle cut away, so the
 *             camera can fly forward from one into the next with true parallax between layers.
 *  - photos:  single photographs on a finely subdivided plane, displaced in depth (sky far, ground
 *             near) so camera moves produce real perspective rather than a flat pan.
 * Around them: drifting dust in the light, animated sun rays, fog, colour grading and water shimmer.
 */

const VERT = /* glsl */ `
uniform float uDepth;
varying vec2 vUv;
varying float vViewZ;
void main() {
  vUv = uv;
  vec3 p = position;
  // heuristic relief for single photographs: upper half (sky, far buildings) recedes, foreground comes forward
  p.z -= uDepth * smoothstep(0.35, 1.0, uv.y);
  p.z += uDepth * 0.22 * (1.0 - smoothstep(0.0, 0.4, uv.y));
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vViewZ = -mv.z;
  gl_Position = projectionMatrix * mv;
}`

const FRAG = /* glsl */ `
uniform sampler2D map;
uniform sampler2D map2;
uniform float uMix;
uniform float uOpacity;
uniform vec3 uHole;    // enabled, half-size of the hole (0.25), feather
uniform float uEdge;   // outer feather (0 = hard edge)
uniform vec4 uWater;   // enabled, top, half-width, widening
uniform float uTime;
uniform vec3 uTint;
uniform float uGrade;
uniform float uBright;
uniform float uContrast;
uniform vec3 uFog;
uniform vec2 uFogRange;
varying vec2 vUv;
varying float vViewZ;
void main() {
  vec2 uv = vUv;
  if (uWater.x > 0.5 && uv.y < 1.0 - uWater.y) {
    float fromTop = 1.0 - uv.y;
    float hw = uWater.z + uWater.w * (fromTop - uWater.y);
    if (abs(uv.x - 0.5) < hw) {
      float d = (fromTop - uWater.y);
      float k = smoothstep(0.0, 0.05, d);
      uv.x += k * 0.0009 * sin(uv.y * 900.0 + uTime * 0.9 + sin(uv.x * 50.0 + uTime * 0.3) * 2.0);
      uv.y += k * 0.0005 * sin(uv.x * 400.0 - uTime * 0.6);
    }
  }
  vec4 t = texture2D(map, uv);
  if (uMix > 0.0) t = mix(t, texture2D(map2, uv), uMix);
  vec3 c = t.rgb;
  float lum = dot(c, vec3(0.299, 0.587, 0.114));
  c = mix(c, c * uTint, uGrade);
  c = (c - 0.5) * uContrast + 0.5;
  c *= uBright;
  float f = smoothstep(uFogRange.x, uFogRange.y, vViewZ);
  c = mix(c, uFog, f * 0.92);
  float a = uOpacity;
  vec2 q = abs(vUv - 0.5);
  float m = max(q.x, q.y);
  if (uHole.x > 0.5) a *= smoothstep(uHole.y - uHole.z, uHole.y, m);
  if (uEdge > 0.0) {
    float e = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
    a *= smoothstep(0.0, uEdge, e);
  }
  if (a < 0.003) discard;
  gl_FragColor = vec4(c, a);
  #include <colorspace_fragment>
}`

const RAYS_VERT = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`
const RAYS_FRAG = /* glsl */ `
uniform vec2 uSun; uniform float uTime; uniform vec3 uColor; uniform float uStrength; uniform float uAspect;
varying vec2 vUv;
void main(){
  vec2 d = vUv - uSun; d.x *= uAspect;
  float r = length(d);
  float a = atan(d.y, d.x);
  float rays = pow(0.5 + 0.5 * sin(a * 17.0 + uTime * 0.21 + sin(a * 5.0 - uTime * 0.13) * 2.4), 3.0) * 0.65
             + pow(0.5 + 0.5 * sin(a * 41.0 - uTime * 0.09), 6.0) * 0.35;
  float fall = exp(-r * 1.9);
  vec3 col = uColor * (rays * fall * 0.42 + exp(-r * 5.5) * 0.55 + exp(-r * 1.2) * 0.08) * uStrength;
  gl_FragColor = vec4(col, 1.0);
}`

const DUST_VERT = /* glsl */ `
attribute float aSeed;
uniform float uTime; uniform float uSize; uniform float uPix; uniform vec3 uBox;
varying float vA;
void main(){
  vec3 p = position;
  p.x += sin(uTime * 0.17 + aSeed * 31.0) * 0.6;
  p.y = mod(p.y + uTime * (0.05 + aSeed * 0.12) + uBox.y, uBox.y * 2.0) - uBox.y;
  p.z += cos(uTime * 0.11 + aSeed * 17.0) * 0.5;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * uPix * (0.4 + aSeed) / max(0.5, -mv.z);
  vA = (0.35 + 0.65 * (0.5 + 0.5 * sin(uTime * (0.6 + aSeed) + aSeed * 50.0))) * smoothstep(0.3, 2.0, -mv.z);
}`
const DUST_FRAG = /* glsl */ `
uniform vec3 uColor; uniform float uAmount; varying float vA;
void main(){
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, d);
  gl_FragColor = vec4(uColor * a * vA * uAmount, 1.0);
}`

const isPhone = () => typeof window !== 'undefined' && (window.matchMedia('(max-width: 760px)').matches || /Mobi|Android|iPhone/i.test(navigator.userAgent))

export const ATMOSPHERES = {
  golden: { tint: [1.06, 0.98, 0.88], grade: 0.35, bright: 1.0, contrast: 1.05, fog: [0.86, 0.68, 0.5], fogNear: 60, fogFar: 260, ray: [1.0, 0.78, 0.5], rays: 0.75, sun: [0.18, 0.86], dust: [1.0, 0.85, 0.62], dustAmt: 0.9, bg: [0.05, 0.08, 0.13] },
  bay: { tint: [1.02, 0.98, 0.98], grade: 0.25, bright: 1.0, contrast: 1.06, fog: [0.62, 0.6, 0.72], fogNear: 60, fogFar: 260, ray: [1.0, 0.74, 0.5], rays: 0.55, sun: [0.5, 0.62], dust: [1.0, 0.9, 0.78], dustAmt: 0.55, bg: [0.06, 0.08, 0.14] },
  interior: { tint: [1.04, 0.97, 0.9], grade: 0.3, bright: 1.02, contrast: 1.04, fog: [0.32, 0.22, 0.15], fogNear: 60, fogFar: 260, ray: [1.0, 0.8, 0.58], rays: 0.38, sun: [0.5, 0.95], dust: [1.0, 0.86, 0.66], dustAmt: 1.0, bg: [0.07, 0.05, 0.04] },
  shore: { tint: [1.03, 0.97, 0.95], grade: 0.3, bright: 1.0, contrast: 1.05, fog: [0.78, 0.6, 0.55], fogNear: 60, fogFar: 260, ray: [1.0, 0.72, 0.55], rays: 0.6, sun: [0.5, 0.7], dust: [1.0, 0.86, 0.74], dustAmt: 0.6, bg: [0.06, 0.08, 0.13] },
  pine: { tint: [1.08, 0.99, 0.86], grade: 0.42, bright: 1.0, contrast: 1.07, fog: [0.82, 0.72, 0.55], fogNear: 60, fogFar: 260, ray: [1.0, 0.82, 0.56], rays: 0.65, sun: [0.85, 0.9], dust: [1.0, 0.9, 0.7], dustAmt: 0.7, bg: [0.06, 0.08, 0.1] },
  dusk: { tint: [1.08, 0.92, 0.9], grade: 0.45, bright: 0.98, contrast: 1.07, fog: [0.7, 0.5, 0.55], fogNear: 60, fogFar: 260, ray: [1.0, 0.62, 0.52], rays: 0.7, sun: [0.55, 0.62], dust: [1.0, 0.78, 0.72], dustAmt: 0.6, bg: [0.07, 0.06, 0.1] },
  night: { tint: [0.92, 0.95, 1.1], grade: 0.35, bright: 0.92, contrast: 1.08, fog: [0.12, 0.14, 0.22], fogNear: 60, fogFar: 260, ray: [0.7, 0.75, 1.0], rays: 0.25, sun: [0.5, 0.9], dust: [0.8, 0.85, 1.0], dustAmt: 0.5, bg: [0.03, 0.04, 0.08] },
}

export class PhotoScene {
  constructor(canvas, opts = {}) {
    this.canvas = canvas
    this.opts = { parallax: 1, drag: false, dust: true, rays: true, ...opts }
    this.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    this.phone = isPhone()
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: !this.phone, alpha: false, powerPreference: 'high-performance' })
    this.maxDpr = Math.min(window.devicePixelRatio || 1, this.phone ? 1.5 : 1.75)
    this.dpr = this.maxDpr
    renderer.setPixelRatio(this.dpr)
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.autoClear = false
    this.renderer = renderer
    this.maxAniso = renderer.capabilities.getMaxAnisotropy()
    this.scene = new THREE.Scene()
    this.camera = new THREE.PerspectiveCamera(opts.fov || 42, 1, 0.05, 4000)
    this.loader = new THREE.TextureLoader()
    this.loader.setCrossOrigin('anonymous')
    this.texCache = new Map()

    // shared uniforms: every photograph reads the same atmosphere
    this.U = {
      uTime: { value: 0 },
      uTint: { value: new THREE.Vector3(1, 1, 1) },
      uGrade: { value: 0.3 },
      uBright: { value: 1 },
      uContrast: { value: 1.05 },
      uFog: { value: new THREE.Color(0.8, 0.7, 0.6) },
      uFogRange: { value: new THREE.Vector2(60, 260) },
    }
    this.atm = { tr: 1, tg: 1, tb: 1, grade: 0.3, bright: 1, contrast: 1.05, fr: 0.8, fg: 0.7, fb: 0.6, fogNear: 60, fogFar: 260, rr: 1, rg: 0.8, rb: 0.5, rays: 0.6, sunX: 0.3, sunY: 0.8, dr: 1, dg: 0.9, db: 0.7, dustAmt: 0.8, br: 0.05, bg: 0.08, bb: 0.13 }
    this.setAtmosphere(ATMOSPHERES[opts.atmosphere || 'golden'], 0)

    // sun rays (screen-space, additive)
    this.rayScene = new THREE.Scene()
    this.rayCam = new THREE.Camera()
    this.rayMat = new THREE.ShaderMaterial({
      vertexShader: RAYS_VERT, fragmentShader: RAYS_FRAG, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uSun: { value: new THREE.Vector2(0.3, 0.8) }, uTime: this.U.uTime, uColor: { value: new THREE.Color(1, 0.8, 0.5) }, uStrength: { value: 0.6 }, uAspect: { value: 1 } },
    })
    this.rayScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.rayMat))

    // dust in the light, carried along with the camera
    const N = this.phone ? 260 : 620
    const pos = new Float32Array(N * 3)
    const seed = new Float32Array(N)
    this.dustBox = new THREE.Vector3(9, 5, 14)
    for (let i = 0; i < N; i++) {
      pos[i * 3] = (Math.random() * 2 - 1) * this.dustBox.x
      pos[i * 3 + 1] = (Math.random() * 2 - 1) * this.dustBox.y
      pos[i * 3 + 2] = -Math.random() * this.dustBox.z * 2
      seed[i] = Math.random()
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1))
    this.dustMat = new THREE.ShaderMaterial({
      vertexShader: DUST_VERT, fragmentShader: DUST_FRAG, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
      uniforms: { uTime: this.U.uTime, uSize: { value: 0.055 }, uPix: { value: 800 }, uBox: { value: this.dustBox }, uColor: { value: new THREE.Color(1, 0.9, 0.7) }, uAmount: { value: 0.8 } },
    })
    this.dust = new THREE.Points(g, this.dustMat)
    this.dust.frustumCulled = false
    this.dust.renderOrder = 1000
    this.dustHolder = new THREE.Group()
    this.dustHolder.add(this.dust)
    if (this.opts.dust) this.scene.add(this.dustHolder)

    // camera rig, driven from outside (GSAP / scroll) + pointer + drag
    this.rig = { x: 0, y: 0, z: 0, lx: 0, ly: 0, lz: -10, roll: 0, fov: opts.fov || 42 }
    this.pointer = { x: 0, y: 0, sx: 0, sy: 0 }
    this.look = { yaw: 0, pitch: 0, vyaw: 0, active: false, px: 0, py: 0 }
    this.time = 0
    this.items = []
    this.hotspots = []
    this.onFrame = null
    this.onHotspots = null
    this.running = false
    this.visible = true
    this.clock = new THREE.Clock()

    this._loop = this.loop.bind(this)
    this._resize = () => this.resize()
    this._move = (e) => {
      const r = this.canvas.getBoundingClientRect()
      this.pointer.x = THREE.MathUtils.clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1.2, 1.2)
      this.pointer.y = THREE.MathUtils.clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1.2, 1.2)
      if (this.look.active) {
        const dx = e.clientX - this.look.px
        const dy = e.clientY - this.look.py
        this.look.px = e.clientX
        this.look.py = e.clientY
        this.look.vyaw = -dx * 0.0016
        this.look.yaw = THREE.MathUtils.clamp(this.look.yaw - dx * 0.0016, -0.32, 0.32)
        this.look.pitch = THREE.MathUtils.clamp(this.look.pitch + dy * 0.0012, -0.16, 0.16)
      }
    }
    this._down = (e) => {
      if (!this.opts.drag) return
      this.look.active = true
      this.look.px = e.clientX
      this.look.py = e.clientY
      canvas.style.cursor = 'grabbing'
    }
    this._up = () => { if (this.look.active) { this.look.active = false; canvas.style.cursor = this.opts.drag ? 'grab' : '' } }
    window.addEventListener('resize', this._resize)
    window.addEventListener('pointermove', this._move, { passive: true })
    window.addEventListener('pointerup', this._up)
    canvas.addEventListener('pointerdown', this._down)
    if (this.opts.drag) { canvas.style.cursor = 'grab'; canvas.style.touchAction = 'pan-y' }
    this.io = new IntersectionObserver(([en]) => { this.visible = en.isIntersecting; if (this.visible) this.start() }, { rootMargin: '120px' })
    this.io.observe(canvas)
    this._vis = () => (document.hidden ? this.stop() : this.visible && this.start())
    document.addEventListener('visibilitychange', this._vis)
    this.resize()
  }

  /* ---------------- atmosphere ---------------- */
  atmTarget(a) {
    return {
      tr: a.tint[0], tg: a.tint[1], tb: a.tint[2], grade: a.grade, bright: a.bright, contrast: a.contrast,
      fr: a.fog[0], fg: a.fog[1], fb: a.fog[2], fogNear: a.fogNear, fogFar: a.fogFar,
      rr: a.ray[0], rg: a.ray[1], rb: a.ray[2], rays: this.opts.rays ? a.rays : 0, sunX: a.sun[0], sunY: a.sun[1],
      dr: a.dust[0], dg: a.dust[1], db: a.dust[2], dustAmt: a.dustAmt, br: a.bg[0], bg: a.bg[1], bb: a.bg[2],
    }
  }
  setAtmosphere(a, _dur) { Object.assign(this.atm, this.atmTarget(a)) }
  applyAtmosphere() {
    const a = this.atm
    this.U.uTint.value.set(a.tr, a.tg, a.tb)
    this.U.uGrade.value = a.grade
    this.U.uBright.value = a.bright
    this.U.uContrast.value = a.contrast
    this.U.uFog.value.setRGB(a.fr, a.fg, a.fb)
    this.U.uFogRange.value.set(a.fogNear, a.fogFar)
    this.rayMat.uniforms.uColor.value.setRGB(a.rr, a.rg, a.rb)
    this.rayMat.uniforms.uStrength.value = a.rays * (this.reduced ? 0.4 : 0.62)
    this.rayMat.uniforms.uSun.value.set(a.sunX + this.pointer.sx * 0.03, a.sunY - this.pointer.sy * 0.02)
    this.dustMat.uniforms.uColor.value.setRGB(a.dr, a.dg, a.db)
    this.dustMat.uniforms.uAmount.value = a.dustAmt
    ;(this._clear || (this._clear = new THREE.Color())).setRGB(a.br, a.bg, a.bb, THREE.SRGBColorSpace)
    this.renderer.setClearColor(this._clear, 1)
  }

  /* ---------------- textures ---------------- */
  texture(ref, w) {
    const url = imgUrl(ref, w)
    if (this.texCache.has(url)) return this.texCache.get(url)
    // Decode off the main thread (ImageBitmap) so loading sharper photographs never stalls scrolling/rendering.
    const p = (typeof createImageBitmap === 'function'
      ? fetch(url, { mode: 'cors' })
          .then((r) => { if (!r.ok) throw new Error('img'); return r.blob() })
          .then((b) => createImageBitmap(b, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'default' }))
          .then((bmp) => {
            const t = new THREE.Texture(bmp)
            t.flipY = false
            t.needsUpdate = true
            return t
          })
      : new Promise((res, rej) => this.loader.load(url, res, undefined, rej))
    ).then((t) => {
      t.colorSpace = THREE.SRGBColorSpace
      t.anisotropy = Math.min(8, this.maxAniso)
      t.generateMipmaps = true
      t.minFilter = THREE.LinearMipmapLinearFilter
      return t
    }).catch(() => new Promise((res) => this.loader.load(url, (t) => { t.colorSpace = THREE.SRGBColorSpace; res(t) }, undefined, () => res(null))))
    this.texCache.set(url, p)
    return p
  }
  texSize(big) {
    const px = Math.max(this.size?.w || innerWidth, this.size?.h || innerHeight) * this.renderer.getPixelRatio()
    if (!big) return px > 1500 ? 1024 : 512
    return px > 1300 && !this.phone ? 2048 : 1024
  }

  /* ---------------- building blocks ---------------- */
  makePlane(ref, { segments = 1, depth = 0, hole = false, feather = 0.06, edge = 0, water = null, order = 0, big = false, aspect = 1 } = {}) {
    const geo = new THREE.PlaneGeometry(1, 1, segments, segments)
    const mat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false,
      uniforms: {
        ...this.U,
        map: { value: null }, map2: { value: null }, uMix: { value: 0 },
        uOpacity: { value: 1 }, uHole: { value: new THREE.Vector3(hole ? 1 : 0, 0.25, feather) }, uEdge: { value: edge },
        uWater: { value: water ? new THREE.Vector4(1, water[0], water[1], water[2]) : new THREE.Vector4(0, 0, 0, 0) },
        uDepth: { value: depth },
      },
    })
    const mesh = new THREE.Mesh(geo, mat)
    mesh.renderOrder = order
    mesh.frustumCulled = false
    mesh.userData = { ref, aspect, depthFactor: depth, targetOpacity: 1, loaded: false }
    // load a light version first; a sharp one is fetched when the plane is about to fill the view
    this.texture(ref, this.texSize(false)).then((t) => {
      if (!t || this.disposed) return
      mat.uniforms.map.value = t
      mesh.userData.loaded = true
      if (t.image && aspect === 'auto') mesh.userData.aspect = t.image.width / t.image.height
      this.onTextureReady?.()
    })
    if (big) this.sharpen(mesh)
    return mesh
  }

  sharpen(mesh) {
    if (mesh.userData.sharp || this.texSize(true) <= this.texSize(false)) return
    mesh.userData.sharp = true
    const mat = mesh.material
    Promise.all([this.texture(mesh.userData.ref, this.texSize(false)), this.texture(mesh.userData.ref, this.texSize(true))]).then(([, t]) => {
      if (!t || this.disposed) return
      mat.uniforms.map2.value = t
      const o = { v: 0 }
      const step = () => {
        if (this.disposed) return
        o.v = Math.min(1, o.v + 0.035)
        mat.uniforms.uMix.value = o.v
        if (o.v < 1) requestAnimationFrame(step)
        else { mat.uniforms.map.value = t; mat.uniforms.uMix.value = 0 }
      }
      step()
    })
  }

  /**
   * Nested chain of AERIS pictures. Picture i sits slightly deeper than picture i-1 (D0 + i*delta) with its
   * middle cut away; sizes are set so that, seen from the chain's axis, every picture lands exactly in the
   * middle half of the one before it. Advancing p scales the chain outward like the original dive
   * (seamless), while the depth gaps give real parallax whenever the camera moves.
   */
  addChain(nums, { D0 = 10, delta = 0.85, position = [0, 0, 0], rotationY = 0, water = {}, feather = 0.05, edge = 0, big = true, cover = 1.07 } = {}) {
    const group = new THREE.Group()
    group.position.set(...position)
    group.rotation.y = rotationY
    const planes = nums.map((n, i) => {
      const m = this.makePlane(n, { hole: i < nums.length - 1, feather, edge: i === 0 ? edge : 0, water: water[n], order: -i, big: big && i < 2 })
      group.add(m)
      return m
    })
    const chain = { type: 'chain', nums, group, planes, D0, delta, opacity: 1, p: 0 }
    chain.layout = () => {
      const fov = THREE.MathUtils.degToRad(this.refFov())
      chain.S0 = 2 * D0 * Math.tan(fov / 2) * Math.max(1, this.size ? this.size.w / this.size.h : 1) * cover
      chain.setP(chain.p)
    }
    chain.setP = (p) => {
      chain.p = p
      const z = Math.pow(2, p)
      planes.forEach((m, i) => {
        const D = D0 + i * delta
        const S = chain.S0 * Math.pow(0.5, i) * (D / D0) * z
        m.position.set(0, 0, -D)
        m.scale.set(S, S, 1)
        // a layer whose visible ring has grown past the screen, or that is still a speck, is skipped
        m.visible = p - i < 1.06 && i - p < 3.6
      })
    }
    chain.sharpenAround = (p) => {
      const k = Math.max(0, Math.floor(p))
      for (let i = k; i <= Math.min(planes.length - 1, k + 2); i++) this.sharpen(planes[i])
    }
    // camera sits on the chain's axis, drifting forward a little as it dives (adds parallax change)
    chain.worldPoint = (p, out = new THREE.Vector3()) => group.localToWorld(out.set(0, 0, -Math.min(p, 6) * 0.12))
    chain.worldLook = (p, out = new THREE.Vector3()) => group.localToWorld(out.set(0, 0, -Math.min(p, 6) * 0.12 - 10))
    chain.layout()
    this.scene.add(group)
    this.items.push(chain)
    return chain
  }

  /** Single photograph with depth relief, sized to cover the view from `dist` in front of it. */
  addPhoto(ref, { position = [0, 0, 0], rotationY = 0, dist = 10, depth = 0.22, edge = 0, cover = 1.06, big = true } = {}) {
    const group = new THREE.Group()
    group.position.set(...position)
    group.rotation.y = rotationY
    const m = this.makePlane(ref, { segments: this.phone ? 40 : 72, depth: 0, edge, aspect: 'auto', big })
    group.add(m)
    const item = { type: 'photo', ref, group, planes: [m], dist, depthK: depth, opacity: 1 }
    item.layout = () => {
      const fov = THREE.MathUtils.degToRad(this.refFov())
      const vh = 2 * dist * Math.tan(fov / 2)
      const vw = vh * this.camera.aspect
      const a = m.userData.aspect === 'auto' ? 1.5 : m.userData.aspect
      let w = vw * cover
      let h = w / a
      if (h < vh * cover) { h = vh * cover; w = h * a }
      // extra margin so pointer/drag moves never show an edge
      w *= 1.14
      h *= 1.14
      m.position.set(0, 0, -dist)
      m.scale.set(w, h, 1)
      m.material.uniforms.uDepth.value = dist * depth
      item.size = [w, h]
    }
    item.worldPoint = (t = 0, out = new THREE.Vector3()) => group.localToWorld(out.set(0, 0, -t * dist * 0.55))
    item.worldLook = (t = 0, out = new THREE.Vector3()) => group.localToWorld(out.set(0, 0, -t * dist * 0.55 - 10))
    this.onTextureReady = ((prev) => () => { prev?.(); this.items.forEach((it) => it.layout()) })(this.onTextureReady)
    item.layout()
    this.scene.add(group)
    this.items.push(item)
    return item
  }

  /** Content is sized for the widest field of view any camera move uses, so fov animations never show an edge. */
  refFov() { return 54 * (this.size && this.size.h > this.size.w ? 1.25 : 1) }

  setItemOpacity(item, v) {
    item.opacity = v
    item.planes.forEach((m) => (m.material.uniforms.uOpacity.value = v))
    item.group.visible = v > 0.002
  }

  /** Hotspots anchored to a point (u, v) on one plane of an item. */
  addHotspot(item, planeIndex, u, v, data) {
    this.hotspots.push({ item, plane: item.planes[planeIndex], u, v, ...data })
  }

  /* ---------------- loop ---------------- */
  resize() {
    const r = this.canvas.parentElement?.getBoundingClientRect() || { width: innerWidth, height: innerHeight }
    const w = Math.max(1, Math.round(r.width))
    const h = Math.max(1, Math.round(r.height))
    // keep the drawing buffer within a pixel budget so large/high-DPI screens never starve the page of frames
    let dpr = Math.min(this.dpr || this.maxDpr, this.maxDpr)
    while (dpr > 0.6 && w * h * dpr * dpr > 3.6e6) dpr -= 0.125
    this.renderer.setPixelRatio(dpr)
    this.curDpr = dpr
    this.renderer.setSize(w, h, false)
    this.camera.aspect = w / h
    this.camera.fov = this.rig.fov * (h > w ? 1.25 : 1)
    this.camera.updateProjectionMatrix()
    this.size = { w, h }
    this.rayMat.uniforms.uAspect.value = w / h
    this.dustMat.uniforms.uPix.value = h * this.renderer.getPixelRatio()
    this.items.forEach((it) => it.layout())
    if (!this.running) this.render()
  }

  start() {
    if (this.running || document.hidden || this.disposed) return
    this.running = true
    this.clock.getDelta()
    this.raf = requestAnimationFrame(this._loop)
  }
  stop() { this.running = false; cancelAnimationFrame(this.raf) }

  update(dt) {
    if (!this.reduced) this.time += dt
    this.U.uTime.value = this.time
    const k = Math.min(1, dt * 2.2)
    const par = this.reduced ? 0 : this.opts.parallax
    this.pointer.sx += (this.pointer.x - this.pointer.sx) * k
    this.pointer.sy += (this.pointer.y - this.pointer.sy) * k
    if (!this.look.active) {
      this.look.yaw += this.look.vyaw
      this.look.vyaw *= 0.9
      // drift back to centre slowly
      this.look.yaw *= 0.995
      this.look.pitch *= 0.99
    }
    this.onFrame?.(dt, this.time)
    const r = this.rig
    const cam = this.camera
    if (Math.abs(cam.fov - r.fov * (this.size.h > this.size.w ? 1.25 : 1)) > 0.01) {
      cam.fov = r.fov * (this.size.h > this.size.w ? 1.25 : 1)
      cam.updateProjectionMatrix()
    }
    const float = this.reduced ? 0 : 1
    const fx = Math.sin(this.time * 0.31) * 0.04 * float
    const fy = Math.sin(this.time * 0.23 + 1) * 0.03 * float
    // camera moves sideways with the pointer: near layers slide more than far ones (true parallax)
    const dir = new THREE.Vector3(r.lx - r.x, r.ly - r.y, r.lz - r.z).normalize()
    const right = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize()
    const up = new THREE.Vector3().crossVectors(right, dir).normalize()
    const off = (this.pointer.sx * 0.22 + fx) * par
    const offY = (-this.pointer.sy * 0.14 + fy) * par
    cam.position.set(r.x, r.y, r.z).addScaledVector(right, off).addScaledVector(up, offY)
    const look = new THREE.Vector3(r.lx, r.ly, r.lz)
    const yaw = this.look.yaw + this.pointer.sx * 0.012 * par
    const pitch = this.look.pitch - this.pointer.sy * 0.008 * par
    const fwd = look.clone().sub(cam.position)
    const len = fwd.length()
    fwd.normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw)
    fwd.applyAxisAngle(right, pitch)
    cam.up.set(0, 1, 0).applyAxisAngle(dir, r.roll || 0)
    cam.lookAt(cam.position.clone().addScaledVector(fwd, len))
    this.dustHolder.position.copy(cam.position)
    this.dustHolder.quaternion.copy(cam.quaternion)
    this.applyAtmosphere()
  }

  render() {
    const R = this.renderer
    R.clear()
    R.render(this.scene, this.camera)
    if (this.atm.rays > 0.01) R.render(this.rayScene, this.rayCam)
    this.projectHotspots()
  }

  projectHotspots() {
    if (!this.onHotspots || !this.hotspots.length) return
    const v = new THREE.Vector3()
    const out = this.hotspots.map((h) => {
      v.set(h.u - 0.5, 0.5 - h.v, 0)
      h.plane.localToWorld(v)
      const camSpace = v.clone().applyMatrix4(this.camera.matrixWorldInverse)
      v.project(this.camera)
      const vis = camSpace.z < 0 && h.item.opacity > 0.6 && Math.abs(v.x) < 0.92 && Math.abs(v.y) < 0.88 && (h.when ? h.when() : true)
      return { id: h.id, x: (v.x * 0.5 + 0.5) * this.size.w, y: (-v.y * 0.5 + 0.5) * this.size.h, visible: vis }
    })
    this.onHotspots(out)
  }

  loop() {
    if (!this.running) return
    if (!this.visible) { this.running = false; return }
    const raw = this.clock.getDelta()
    const dt = Math.min(0.05, raw)
    this.adapt(raw)
    this.update(dt)
    this.render()
    this.raf = requestAnimationFrame(this._loop)
  }

  /** Dynamic resolution: if frames get slow, render fewer pixels (and recover when there is headroom). */
  adapt(raw) {
    this._ft = this._ft == null ? raw : this._ft * 0.9 + raw * 0.1
    this._n = (this._n || 0) + 1
    if (this._n < 40) return
    if (this._ft > 0.024 && this.curDpr > 0.6) { this.dpr = Math.max(0.6, this.curDpr - 0.25); this._n = 0; this.resize() }
    else if (this._ft < 0.0135 && this.curDpr < this.maxDpr && this._n > 240) { this.dpr = Math.min(this.maxDpr, this.curDpr + 0.125); this._n = 0; this.resize() }
  }

  renderNow() { this.update(0.016); this.render() }

  dispose() {
    this.disposed = true
    this.stop()
    this.io.disconnect()
    window.removeEventListener('resize', this._resize)
    window.removeEventListener('pointermove', this._move)
    window.removeEventListener('pointerup', this._up)
    document.removeEventListener('visibilitychange', this._vis)
    this.canvas.removeEventListener('pointerdown', this._down)
    this.scene.traverse((o) => { o.geometry?.dispose(); o.material?.dispose() })
    this.texCache.forEach((p) => p.then((t) => t?.dispose()))
    this.rayMat.dispose()
    this.renderer.dispose()
    this.renderer.forceContextLoss?.()
  }
}

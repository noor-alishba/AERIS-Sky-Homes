// AERIS — endless dive through one ring of 33 photographs (WebGL 2, single pass).
import { pictures, picUrl } from '../data/pictures.js'

const N = 33
const WATER = { 0: [0.59, 1.0, 0.0], 1: [0.675, 1.0, 0.0], 2: [0.835, 1.0, 0.0], 5: [0.735, 0.24, 1.05] }

const VS = `#version 300 es
in vec2 aPos; void main(){ gl_Position = vec4(aPos,0.0,1.0); }`

const FS = `#version 300 es
precision highp float;
uniform vec2 uRes; uniform float uSide; uniform float uF; uniform float uTime; uniform float uMotion;
uniform sampler2D uA0, uA1, uA2, uB0, uB1, uB2; // B = better version fading in over A
uniform vec3 uMix; uniform vec4 uW0, uW1, uW2; uniform vec3 uTexSize;
out vec4 o;
float edgeDist(vec2 uv){ return min(min(uv.x, 1.0-uv.x), min(uv.y, 1.0-uv.y)); }
vec2 water(vec2 uv, vec4 w, float sidePx){
  if (w.x < 0.5 || uMotion < 0.5) return uv;
  float top = w.y; float hw = w.z + w.w * max(uv.y - top, 0.0);
  if (uv.y < top || abs(uv.x - 0.5) > hw) return uv;
  // fade toward both edges of this picture's own ring (outer edge and the inner half-size square)
  float outer = edgeDist(uv);
  vec2 q = abs(uv - 0.5);
  float inner = max(q.x, q.y) - 0.25;
  float fade = smoothstep(0.0, 0.04, outer) * smoothstep(0.0, 0.04, inner) * smoothstep(top, top + 0.03, uv.y);
  float r = sin(uv.y * 1400.0 + uTime * 0.7 + sin(uv.x * 60.0 + uTime * 0.25) * 2.0) + 0.5 * sin(uv.y * 2300.0 - uTime * 0.45);
  return uv + vec2(r * 0.45 / sidePx * fade, 0.0);
}
vec4 tap(sampler2D a, sampler2D b, float m, vec2 uv){
  vec4 ca = texture(a, uv, -0.5);
  if (m <= 0.0) return ca;
  return mix(ca, texture(b, uv, -0.5), m);
}
void main(){
  vec2 p = gl_FragCoord.xy - 0.5 * uRes; p.y = -p.y;
  vec2 uv0 = p / uSide + 0.5;
  vec2 uv1 = (uv0 - 0.5) * 2.0 + 0.5;
  vec2 uv2 = (uv0 - 0.5) * 4.0 + 0.5;
  vec4 c = tap(uA0, uB0, uMix.x, water(uv0, uW0, uSide));
  float e1 = edgeDist(uv1);
  if (e1 > 0.0) {
    float w1 = 0.03 * (1.0 - smoothstep(0.72, 1.0, uF));
    float a1 = w1 <= 0.0001 ? 1.0 : smoothstep(0.0, w1, e1);
    vec4 c1 = tap(uA1, uB1, uMix.y, water(uv1, uW1, uSide * 0.5));
    float e2 = edgeDist(uv2);
    if (e2 > 0.0) {
      float a2 = smoothstep(0.0, 0.03, e2);
      c1 = mix(c1, tap(uA2, uB2, uMix.z, water(uv2, uW2, uSide * 0.25)), a2);
    }
    c = mix(c, c1, a1);
  }
  o = vec4(c.rgb, 1.0);
}`

function loadImage(src) {
  return new Promise((res, rej) => {
    const i = new Image()
    i.crossOrigin = 'anonymous'
    i.decoding = 'async'
    i.onload = () => (i.decode ? i.decode().then(() => res(i), () => res(i)) : res(i))
    i.onerror = rej
    i.src = src
  })
}

export class Dive {
  constructor(canvas, { onState, onProgress, reduced } = {}) {
    this.canvas = canvas
    this.onState = onState
    this.onProgress = onProgress
    this.reduced = reduced
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' })
    if (!gl) throw new Error('webgl2')
    this.gl = gl
    gl.clearColor(13 / 255, 20 / 255, 32 / 255, 1)
    this.prog = this.program(VS, FS)
    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const loc = gl.getAttribLocation(this.prog, 'aPos')
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
    gl.useProgram(this.prog)
    this.u = {}
    for (const n of ['uRes', 'uSide', 'uF', 'uTime', 'uMotion', 'uMix', 'uW0', 'uW1', 'uW2', 'uA0', 'uA1', 'uA2', 'uB0', 'uB1', 'uB2']) this.u[n] = gl.getUniformLocation(this.prog, n)
    ;['uA0', 'uA1', 'uA2', 'uB0', 'uB1', 'uB2'].forEach((n, i) => gl.uniform1i(this.u[n], i))
    this.aniso = gl.getExtension('EXT_texture_filter_anisotropic')
    this.blank = this.makeTex(1)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([13, 20, 32, 255]))

    // per picture: shown texture, better texture fading in, fade start time, size of shown
    this.pics = Array.from({ length: N }, () => ({ tex: null, size: 0, next: null, nextSize: 0, fade: 0, loading: {}, pending: null }))
    this.uploads = [] // strip uploads in progress
    this.sharpActive = 0

    this.T = 4.1
    this.v = 0
    this.dir = 1
    this.paused = false
    this.drift = reduced ? 0 : 0.085
    this.time = 0
    this.last = performance.now()
    this.frameTimes = []
    this.running = false
    this._loop = this.loop.bind(this)
    this.resize()
  }

  program(vs, fs) {
    const gl = this.gl
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x }
    const p = gl.createProgram()
    gl.attachShader(p, sh(gl.VERTEX_SHADER, vs))
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs))
    gl.linkProgram(p)
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p))
    return p
  }

  makeTex(size) {
    const gl = this.gl
    const t = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, t)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, size > 1 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    if (this.aniso && size > 1) gl.texParameterf(gl.TEXTURE_2D, this.aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8)
    return t
  }

  resize() {
    const dprMax = Math.min(window.devicePixelRatio || 1, 2)
    let dpr = dprMax
    const w = window.innerWidth
    const h = window.innerHeight
    while (w * h * dpr * dpr > 9.5e6 && dpr > 1) dpr -= 0.25
    this.canvas.width = Math.round(w * dpr)
    this.canvas.height = Math.round(h * dpr)
    this.canvas.style.width = w + 'px'
    this.canvas.style.height = h + 'px'
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height)
    const phone = /Mobi|Android|iPhone/i.test(navigator.userAgent)
    this.sharpSize = this.canvas.width > 1100 && !phone ? 4096 : this.canvas.width > 560 ? 2048 : 1024
  }

  /** Load all 512 px pictures first (the page opens once they are in). */
  async preload() {
    let done = 0
    await Promise.all(pictures.map(async (p, i) => {
      try {
        const img = await loadImage(picUrl(p.n, 512))
        this.setFull(i, img, 512)
      } catch {
        /* missing picture: stays blank */
      }
      done++
      this.onProgress?.(done / N)
    }))
    return this.pics.filter((p) => p.tex).length
  }

  setFull(i, img, size) {
    const gl = this.gl
    const t = this.makeTex(size)
    gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img)
    gl.generateMipmap(gl.TEXTURE_2D)
    this.present(i, t, size)
  }

  present(i, tex, size) {
    const p = this.pics[i]
    if (p.size >= size && p.tex) { this.gl.deleteTexture(tex); return }
    if (!p.tex) { p.tex = tex; p.size = size; return }
    if (p.next) this.gl.deleteTexture(p.next)
    p.next = tex
    p.nextSize = size
    p.fade = this.time
  }

  /** Large textures are handed to the GPU a strip of rows per frame so no frame is held up. */
  queueStrips(i, img, size) {
    const gl = this.gl
    const t = this.makeTex(size)
    gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(size)) + 1, gl.RGBA8, size, size)
    this.uploads.push({ i, img, size, tex: t, row: 0, rows: size === 4096 ? 128 : 256 })
  }

  pumpUploads(frameMs) {
    if (!this.uploads.length) return
    const gl = this.gl
    const u = this.uploads[0]
    const strips = frameMs > 12 ? 2 : 1
    gl.bindTexture(gl.TEXTURE_2D, u.tex)
    try {
      for (let s = 0; s < strips && u.row < u.size; s++) {
        const h = Math.min(u.rows, u.size - u.row)
        gl.pixelStorei(gl.UNPACK_SKIP_ROWS, u.row)
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, u.row, u.size, h, gl.RGBA, gl.UNSIGNED_BYTE, u.img)
        u.row += h
      }
      gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0)
    } catch {
      gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0)
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, u.size, u.size, gl.RGBA, gl.UNSIGNED_BYTE, u.img)
      u.row = u.size
    }
    if (u.row >= u.size) {
      gl.generateMipmap(gl.TEXTURE_2D)
      this.uploads.shift()
      if (this.isWanted(u.i, u.size)) this.present(u.i, u.tex, u.size)
      else gl.deleteTexture(u.tex)
    }
  }

  ringDist(i) {
    const k = ((Math.floor(this.T) % N) + N) % N
    let d = i - k
    if (d > N / 2) d -= N
    if (d < -N / 2) d += N
    return d * (this.dir >= 0 ? 1 : -1) // positive = ahead in the direction of travel
  }

  isWanted(i, size) {
    const d = this.ringDist(i)
    if (size === 1024) return d >= -5 && d <= 13
    return d >= -1 && d <= (size === 2048 ? 6 : 3)
  }

  schedule() {
    const k = ((Math.floor(this.T) % N) + N) % N
    const fast = Math.abs(this.v) > 1.4
    // release textures that drifted too far
    this.pics.forEach((p, i) => {
      const d = Math.abs(this.ringDist(i))
      const keepSharp = this.sharpSize === 2048 ? 6 : 3
      if (p.size > 1024 && d > keepSharp + 1) { this.downgrade(i, 1024) }
      if (p.size === 1024 && d > 13) { this.downgrade(i, 512) }
    })
    // 1024 px: up to nine ahead and five behind, one at a time, nearest first
    if (!this.loading1024) {
      const order = []
      for (let s = 0; s <= 9; s++) order.push(s)
      for (let s = 1; s <= 5; s++) order.splice(Math.min(order.length, s * 2), 0, -s)
      for (const s of order) {
        const i = (((k + s * this.dir) % N) + N) % N
        if (this.pics[i].size < 1024 && !this.pics[i].loading[1024]) {
          this.fetchLevel(i, 1024)
          break
        }
      }
    }
    // sharp version for the picture on screen, the next three in the direction of travel and one behind
    if (fast || this.sharpSize <= 1024) return
    for (const s of [0, 1, 2, 3, -1]) {
      if (this.sharpActive >= 3) break
      const i = (((k + s * this.dir) % N) + N) % N
      const p = this.pics[i]
      if (p.size < this.sharpSize && !p.loading[this.sharpSize] && !(p.next && p.nextSize >= this.sharpSize)) this.fetchLevel(i, this.sharpSize)
    }
  }

  downgrade(i, size) {
    const p = this.pics[i]
    // keep showing current until a smaller version exists; simplest: reload smaller version
    if (p.loading[size]) return
    p.loading[size] = true
    loadImage(picUrl(i + 1, size)).then((img) => {
      p.loading[size] = false
      if (this.destroyed) return
      const gl = this.gl
      const t = this.makeTex(size)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img)
      gl.generateMipmap(gl.TEXTURE_2D)
      if (p.tex) gl.deleteTexture(p.tex)
      if (p.next) { gl.deleteTexture(p.next); p.next = null }
      p.tex = t
      p.size = size
    }, () => (p.loading[size] = false))
  }

  fetchLevel(i, size) {
    const p = this.pics[i]
    p.loading[size] = true
    if (size === 1024) this.loading1024 = true
    else this.sharpActive++
    loadImage(picUrl(i + 1, size)).then((img) => {
      if (this.destroyed) return
      if (!this.isWanted(i, size)) return
      const real = img.naturalWidth || size
      if (size <= 1024 || real !== size || img.naturalHeight !== real) this.setFull(i, img, Math.min(size, real))
      else this.queueStrips(i, img, size)
    }).catch(() => {}).finally(() => {
      p.loading[size] = false
      if (size === 1024) this.loading1024 = false
      else this.sharpActive--
    })
  }

  push(dv) {
    this.v = Math.max(-3.2, Math.min(3.2, this.v + dv))
    if (dv !== 0) this.dir = dv > 0 ? 1 : -1
  }

  togglePause() { this.paused = !this.paused }

  start() {
    if (this.running) return
    this.running = true
    this.last = performance.now()
    requestAnimationFrame(this._loop)
  }
  stop() { this.running = false }

  loop(now) {
    if (!this.running) return
    const ms = Math.min(100, now - this.last)
    const dt = ms / 1000
    this.last = now
    this.time += dt
    // motion
    const drift = this.paused ? 0 : this.drift * this.dir
    const rate = Math.abs(this.v) > Math.abs(drift) ? 1.6 : 0.8
    this.v += (drift - this.v) * (1 - Math.exp(-rate * dt))
    this.T += this.v * dt
    this.pumpUploads(ms)
    if ((this._sch = (this._sch || 0) + dt) > 0.12) { this._sch = 0; this.schedule() }
    this.draw()
    this.emit()
    requestAnimationFrame(this._loop)
  }

  draw() {
    const gl = this.gl
    const k = Math.floor(this.T)
    const f = this.T - k
    const W = this.canvas.width
    const H = this.canvas.height
    gl.uniform2f(this.u.uRes, W, H)
    gl.uniform1f(this.u.uSide, Math.max(W, H) * Math.pow(2, f))
    gl.uniform1f(this.u.uF, f)
    gl.uniform1f(this.u.uTime, this.time)
    gl.uniform1f(this.u.uMotion, this.reduced ? 0 : 1)
    const mix = []
    for (let j = 0; j < 3; j++) {
      const i = (((k + j) % N) + N) % N
      const p = this.pics[i]
      let m = 0
      if (p.next) {
        m = Math.min(1, (this.time - p.fade) / 0.45)
        m = m * m * (3 - 2 * m)
        if (m >= 1) { gl.deleteTexture(p.tex); p.tex = p.next; p.size = p.nextSize; p.next = null; m = 0 }
      }
      mix.push(m)
      gl.activeTexture(gl.TEXTURE0 + j)
      gl.bindTexture(gl.TEXTURE_2D, p.tex || this.blank)
      gl.activeTexture(gl.TEXTURE3 + j)
      gl.bindTexture(gl.TEXTURE_2D, p.next || this.blank)
      const w = WATER[i]
      gl.uniform4f(this.u['uW' + j], w ? 1 : 0, w ? w[0] : 0, w ? w[1] : 0, w ? w[2] : 0)
    }
    gl.uniform3f(this.u.uMix, mix[0], mix[1], mix[2])
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }

  emit() {
    const k = Math.floor(this.T)
    const f = this.T - k
    const cur = (((k + (f > 0.5 ? 1 : 0)) % N) + N) % N
    const a = ((k % N) + N) % N
    const b = (a + 1) % N
    const s = f * f * (3 - 2 * f)
    const height = pictures[a].height + (pictures[b].height - pictures[a].height) * s
    this.onState?.({ cur, next: (cur + 1) % N, height, T: this.T })
  }

  destroy() {
    this.destroyed = true
    this.stop()
    const gl = this.gl
    this.pics.forEach((p) => { if (p.tex) gl.deleteTexture(p.tex); if (p.next) gl.deleteTexture(p.next) })
    this.uploads.forEach((u) => gl.deleteTexture(u.tex))
    gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
}

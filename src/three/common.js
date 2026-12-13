import * as THREE from 'three'

/* ---------- random ---------- */
export function rng(seed = 1) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/* ---------- sky dome ---------- */
export function makeSky({ top, mid, horizon, ground, sunDir, sunColor, sunSize = 0.9994, glow = 0.35 }) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTop: { value: new THREE.Color(top) },
      uMid: { value: new THREE.Color(mid) },
      uHorizon: { value: new THREE.Color(horizon) },
      uGround: { value: new THREE.Color(ground) },
      uSunDir: { value: sunDir.clone().normalize() },
      uSunColor: { value: new THREE.Color(sunColor) },
      uSunSize: { value: sunSize },
      uGlow: { value: glow },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main(){
        vDir = normalize(position);
        vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0);
        gl_Position = p.xyww;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uTop, uMid, uHorizon, uGround, uSunDir, uSunColor;
      uniform float uSunSize, uGlow;
      varying vec3 vDir;
      void main(){
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 col;
        if (h > 0.0) {
          float a = pow(clamp(h, 0.0, 1.0), 0.45);
          col = mix(uHorizon, uMid, smoothstep(0.0, 0.35, a));
          col = mix(col, uTop, smoothstep(0.35, 1.0, a));
        } else {
          col = mix(uHorizon, uGround, smoothstep(0.0, 0.08, -h));
        }
        float s = max(dot(d, normalize(uSunDir)), 0.0);
        col += uSunColor * pow(s, 18.0) * uGlow;
        col += uSunColor * pow(s, 220.0) * 0.6;
        col += uSunColor * smoothstep(uSunSize, uSunSize + 0.0004, s) * 2.0;
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 24), mat)
  mesh.renderOrder = -10
  mesh.frustumCulled = false
  return mesh
}

/** Build a PMREM environment from a sky mesh so glass and water reflect the same sky. */
export function envFromSky(renderer, sky) {
  const pm = new THREE.PMREMGenerator(renderer)
  const s = new THREE.Scene()
  const clone = sky.clone()
  clone.material = sky.material.clone()
  // the env pass has no tonemapping chunk effect issues; keep the colours
  s.add(clone)
  const rt = pm.fromScene(s, 0.02)
  pm.dispose()
  clone.geometry.dispose()
  clone.material.dispose()
  return rt.texture
}

/* ---------- canvas textures ---------- */
export function canvasTexture(w, h, draw, { repeat = [1, 1], srgb = true } = {}) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d')
  draw(g, w, h)
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(repeat[0], repeat[1])
  t.anisotropy = 8
  if (srgb) t.colorSpace = THREE.SRGBColorSpace
  return t
}

/** Curtain wall: mullions + panes with a few lit windows. Returns {map, emissive}. */
export function curtainWall({ seed = 3, cols = 16, rows = 1, lit = 0.18, warm = '#ffc98a', frame = '#c9c4ba', pane = '#22303f', paneTop = '#5c6f86', w = 512, h = 64 }) {
  const r = rng(seed)
  const lights = []
  const map = canvasTexture(w, h, (g) => {
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < cols; x++) {
        const cw = w / cols
        const ch = h / rows
        const grd = g.createLinearGradient(0, y * ch, 0, (y + 1) * ch)
        grd.addColorStop(0, paneTop)
        grd.addColorStop(1, pane)
        g.fillStyle = grd
        g.fillRect(x * cw, y * ch, cw, ch)
        if (r() < lit) lights.push([x, y])
      }
    g.fillStyle = frame
    for (let x = 0; x <= cols; x++) g.fillRect((x * w) / cols - 1.5, 0, 3, h)
    for (let y = 0; y <= rows; y++) g.fillRect(0, (y * h) / rows - 2, w, 4)
  })
  const emissive = canvasTexture(w, h, (g) => {
    g.fillStyle = '#000'
    g.fillRect(0, 0, w, h)
    for (const [x, y] of lights) {
      const cw = w / cols
      const ch = h / rows
      const grd = g.createLinearGradient(0, y * ch, 0, (y + 1) * ch)
      grd.addColorStop(0, warm)
      grd.addColorStop(1, '#7a4a1c')
      g.fillStyle = grd
      g.fillRect(x * cw + 3, y * ch + 4, cw - 6, ch - 8)
    }
  })
  return { map, emissive }
}

export function noiseNormal(seed = 7, size = 256) {
  const r = rng(seed)
  // smooth-ish height field -> normal map
  const hgt = new Float32Array(size * size)
  for (let o = 0; o < 4; o++) {
    const f = 4 << o
    const amp = 1 / (o + 1)
    const ph = [r() * 6.28, r() * 6.28, r() * 6.28]
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const u = (x / size) * Math.PI * 2
        const v = (y / size) * Math.PI * 2
        hgt[y * size + x] += amp * (Math.sin(u * f + ph[0] + Math.sin(v * f * 0.5 + ph[1])) * 0.6 + Math.sin(v * f * 1.3 + ph[2]) * 0.4)
      }
  }
  const data = new Uint8Array(size * size * 4)
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const i = y * size + x
      const dx = hgt[y * size + ((x + 1) % size)] - hgt[y * size + ((x - 1 + size) % size)]
      const dy = hgt[((y + 1) % size) * size + x] - hgt[((y - 1 + size) % size) * size + x]
      const n = new THREE.Vector3(-dx * 0.6, -dy * 0.6, 1).normalize()
      data[i * 4] = (n.x * 0.5 + 0.5) * 255
      data[i * 4 + 1] = (n.y * 0.5 + 0.5) * 255
      data[i * 4 + 2] = (n.z * 0.5 + 0.5) * 255
      data[i * 4 + 3] = 255
    }
  const t = new THREE.DataTexture(data, size, size)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.needsUpdate = true
  return t
}

/* ---------- geometry helpers ---------- */
export function roundedRectPoints(w, d, r, seg = 6) {
  const pts = []
  const hw = w / 2 - r
  const hd = d / 2 - r
  const corners = [
    [hw, hd, 0],
    [-hw, hd, Math.PI / 2],
    [-hw, -hd, Math.PI],
    [hw, -hd, (Math.PI * 3) / 2],
  ]
  for (const [cx, cz, a0] of corners)
    for (let i = 0; i <= seg; i++) {
      const a = a0 + (i / seg) * (Math.PI / 2)
      pts.push(new THREE.Vector2(cx + Math.cos(a) * r, cz + Math.sin(a) * r))
    }
  return pts
}

/** Extrude a closed outline vertically into an open wall with UVs that run along the perimeter. */
export function wallFromOutline(points, height, uvPerUnit = 1) {
  const n = points.length
  const pos = []
  const uv = []
  const idx = []
  let acc = 0
  const lens = [0]
  for (let i = 1; i <= n; i++) {
    acc += points[i % n].distanceTo(points[i - 1])
    lens.push(acc)
  }
  for (let i = 0; i <= n; i++) {
    const p = points[i % n]
    pos.push(p.x, 0, p.y, p.x, height, p.y)
    const u = lens[i] * uvPerUnit
    uv.push(u, 0, u, 1)
  }
  for (let i = 0; i < n; i++) {
    const a = i * 2
    idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

export function slabFromOutline(points, depth) {
  const shape = new THREE.Shape(points.map((p) => new THREE.Vector2(p.x, -p.y)))
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 4 })
  g.rotateX(-Math.PI / 2)
  return g
}

export function box(w, h, d, mat, x = 0, y = 0, z = 0, cast = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat)
  m.position.set(x, y + h / 2, z)
  m.castShadow = cast
  m.receiveShadow = true
  return m
}

/** Simple terrain from a height function. Vertex colours from a colour function. */
export function terrain(size, seg, heightFn, colorFn) {
  const g = new THREE.PlaneGeometry(size, size, seg, seg)
  g.rotateX(-Math.PI / 2)
  const p = g.attributes.position
  const colors = []
  const c = new THREE.Color()
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i)
    const z = p.getZ(i)
    const y = heightFn(x, z)
    p.setY(i, y)
    colorFn(c, x, y, z)
    colors.push(c.r, c.g, c.b)
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  g.computeVertexNormals()
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 }))
  m.receiveShadow = true
  return m
}

/** Instanced trees: cypress (tall), olive (round), pine/palm handled by caller. */
export function instancedTrees(kind, placements, seed = 5) {
  const r = rng(seed)
  const group = new THREE.Group()
  const n = placements.length
  if (!n) return group
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#6e5a46', roughness: 1 })
  let crownGeo, crownMat, trunkGeo
  if (kind === 'cypress') {
    crownGeo = new THREE.CapsuleGeometry(0.32, 2.6, 4, 8)
    crownMat = new THREE.MeshStandardMaterial({ color: '#4d6640', roughness: 0.95 })
    trunkGeo = new THREE.CylinderGeometry(0.06, 0.08, 0.5, 5)
  } else if (kind === 'olive') {
    crownGeo = new THREE.IcosahedronGeometry(0.9, 1)
    crownMat = new THREE.MeshStandardMaterial({ color: '#9aa57a', roughness: 1, flatShading: true })
    trunkGeo = new THREE.CylinderGeometry(0.1, 0.16, 0.9, 5)
  } else if (kind === 'pine') {
    crownGeo = new THREE.SphereGeometry(1, 10, 6)
    crownGeo.scale(1.3, 0.55, 1.3)
    crownMat = new THREE.MeshStandardMaterial({ color: '#5f7a4c', roughness: 1, flatShading: true })
    trunkGeo = new THREE.CylinderGeometry(0.08, 0.12, 2.2, 5)
  } else {
    // palm: trunk + crown of fronds (flattened cone)
    crownGeo = new THREE.SphereGeometry(1, 9, 5)
    crownGeo.scale(1.5, 0.32, 1.5)
    crownMat = new THREE.MeshStandardMaterial({ color: '#6f8a56', roughness: 0.9, flatShading: true })
    trunkGeo = new THREE.CylinderGeometry(0.07, 0.12, 3.2, 6)
  }
  const crowns = new THREE.InstancedMesh(crownGeo, crownMat, n)
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, n)
  crowns.castShadow = trunks.castShadow = true
  crowns.receiveShadow = true
  const m = new THREE.Matrix4()
  const q = new THREE.Quaternion()
  const s = new THREE.Vector3()
  const v = new THREE.Vector3()
  const col = new THREE.Color()
  placements.forEach((pl, i) => {
    const sc = pl.s ?? 0.8 + r() * 0.5
    const [x, y, z] = pl.p
    q.setFromEuler(new THREE.Euler(0, r() * 6.28, 0))
    if (kind === 'cypress') {
      s.set(sc, sc * (0.9 + r() * 0.4), sc)
      v.set(x, y + 0.25 + 1.6 * s.y, z)
      m.compose(v, q, s)
      crowns.setMatrixAt(i, m)
      v.set(x, y + 0.25 * sc, z)
      m.compose(v, q, new THREE.Vector3(sc, sc, sc))
      trunks.setMatrixAt(i, m)
    } else if (kind === 'olive') {
      s.set(sc * 1.2, sc * 0.8, sc * 1.1)
      v.set(x, y + 0.9 * sc + 0.5 * sc, z)
      m.compose(v, q, s)
      crowns.setMatrixAt(i, m)
      v.set(x, y + 0.45 * sc, z)
      m.compose(v, q, new THREE.Vector3(sc, sc, sc))
      trunks.setMatrixAt(i, m)
    } else if (kind === 'pine') {
      v.set(x, y + 2.2 * sc, z)
      m.compose(v, q, new THREE.Vector3(sc, sc, sc))
      crowns.setMatrixAt(i, m)
      v.set(x, y + 1.1 * sc, z)
      m.compose(v, q, new THREE.Vector3(sc, sc, sc))
      trunks.setMatrixAt(i, m)
    } else {
      const lean = new THREE.Quaternion().setFromEuler(new THREE.Euler((r() - 0.5) * 0.25, r() * 6.28, (r() - 0.5) * 0.25))
      v.set(x, y + 3.2 * sc, z)
      m.compose(v, lean, new THREE.Vector3(sc, sc, sc))
      crowns.setMatrixAt(i, m)
      v.set(x, y + 1.6 * sc, z)
      m.compose(v, lean, new THREE.Vector3(sc, sc, sc))
      trunks.setMatrixAt(i, m)
    }
    col.set(crownMat.color).offsetHSL((r() - 0.5) * 0.03, 0, (r() - 0.5) * 0.08)
    crowns.setColorAt(i, col)
  })
  group.add(trunks, crowns)
  return group
}

export function disposeObject(root) {
  root.traverse((o) => {
    if (o.geometry) o.geometry.dispose()
    if (o.material) {
      const mats = Array.isArray(o.material) ? o.material : [o.material]
      mats.forEach((mm) => {
        for (const k in mm) if (mm[k] && mm[k].isTexture) mm[k].dispose()
        mm.dispose()
      })
    }
  })
}

export function hasWebGL() {
  try {
    const c = document.createElement('canvas')
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')))
  } catch {
    return false
  }
}

/**
 * Massing material for instanced boxes: procedural window grid in world space, so tall and short
 * blocks share the same window scale. Lit windows are hashed per cell.
 */
export function massingMaterial({ wall = '#d9d0c3', glass = '#3a4656', warm = '#ffc07a', lit = 0.08, litIntensity = 0.0, glassAmount = 0.55, roughness = 0.75 } = {}) {
  const mat = new THREE.MeshStandardMaterial({ color: wall, roughness, metalness: 0.05 })
  const u = {
    uGlass: { value: new THREE.Color(glass) }, uWarm: { value: new THREE.Color(warm) },
    uLit: { value: lit }, uLitI: { value: litIntensity }, uGA: { value: glassAmount },
  }
  mat.userData.u = u
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u)
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vGrid; varying float vSide;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 gwp = vec4(position,1.0);
        #ifdef USE_INSTANCING
          gwp = instanceMatrix * gwp;
        #endif
        vec3 an = abs(objectNormal);
        vSide = an.y > 0.5 ? 0.0 : 1.0;
        vGrid = an.x > 0.5 ? gwp.zy : gwp.xy;`)
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec2 vGrid; varying float vSide;
        uniform vec3 uGlass, uWarm; uniform float uLit, uLitI, uGA;
        float gh(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 gc = vGrid / vec2(1.5, 1.05);
        vec2 gf = fract(gc);
        float gm = step(0.14, gf.x) * step(gf.x, 0.86) * step(0.2, gf.y) * step(gf.y, 0.84) * vSide;
        diffuseColor.rgb = mix(diffuseColor.rgb, uGlass, gm * uGA);
        float glit = step(1.0 - uLit, gh(floor(gc))) * gm;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += uWarm * glit * uLitI;`)
  }
  return mat
}

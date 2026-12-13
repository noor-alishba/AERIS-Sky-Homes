import * as THREE from 'three'
import {
  rng, curtainWall, massingMaterial, roundedRectPoints, wallFromOutline, slabFromOutline, box, terrain,
  instancedTrees, noiseNormal, canvasTexture,
} from './common.js'

/* Each world returns:
   { root, atmosphere:{top,mid,horizon,ground,sun,sunColor,fog,fogDensity,exposure,hemi:[sky,ground,int],sunInt},
     camera:{target:[x,y,z], radius, azimuth, elevation, fov, minEl, maxEl},
     hotspots:[{id,label,text,pos:[x,y,z]}], tick(t) } */

function water({ color = '#1b2a3a', size = 1400, rough = 0.14, repeat = 160 } = {}) {
  const normal = noiseNormal(11, 256)
  normal.repeat.set(repeat, repeat)
  const mat = new THREE.MeshStandardMaterial({
    color, roughness: rough, metalness: 0.55, normalMap: normal, normalScale: new THREE.Vector2(0.16, 0.16),
  })
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat)
  m.rotation.x = -Math.PI / 2
  m.receiveShadow = true
  return { mesh: m, tick: (t) => { normal.offset.set(t * 0.004, t * 0.0065) } }
}

function stoneTexture(seed, base = '#d8c6a8', line = '#b9a483', w = 512, h = 512, rows = 14) {
  const r = rng(seed)
  return canvasTexture(w, h, (g) => {
    g.fillStyle = base
    g.fillRect(0, 0, w, h)
    const rh = h / rows
    for (let y = 0; y < rows; y++) {
      let x = -r() * 60
      while (x < w) {
        const bw = 40 + r() * 70
        const sh = (r() - 0.5) * 18
        g.fillStyle = `rgb(${216 + sh},${198 + sh},${168 + sh})`
        g.fillRect(x + 1, y * rh + 1, bw - 2, rh - 2)
        x += bw
      }
      g.fillStyle = line
      g.fillRect(0, y * rh, w, 1.5)
    }
  })
}

/* =====================================================================
   WORLD 01 — AERIS SKY TOWER (golden hour, city, bay)
   ===================================================================== */
export function skyTower({ quality = 1 } = {}) {
  const root = new THREE.Group()
  const r = rng(42)
  const floors = 52
  const fh = 0.92
  const outline = roundedRectPoints(6.4, 4.4, 1.3, 5)
  const slabMat = new THREE.MeshStandardMaterial({ color: '#e9e2d6', roughness: 0.55 })
  const cw = curtainWall({ seed: 9, cols: 10, rows: floors, lit: 0.07, pane: '#0f1822', paneTop: '#3d4f64', frame: '#b9b3a8', w: 1024, h: 2048, warm: '#ffcf96' })
  const perim = outline.reduce((a, p, i) => a + p.distanceTo(outline[(i + 1) % outline.length]), 0)
  const glassMat = new THREE.MeshStandardMaterial({
    map: cw.map, emissiveMap: cw.emissive, emissive: new THREE.Color('#ffb46b'), emissiveIntensity: 0.55,
    roughness: 0.05, metalness: 0.9, envMapIntensity: 1.5,
  })
  cw.map.repeat.set(perim / 12, 1)
  cw.emissive.repeat.set(perim / 12, 1)
  const slabGeo = slabFromOutline(roundedRectPoints(6.62, 4.62, 1.36, 5), 0.1)
  const wallGeos = []
  for (let i = 0; i < floors; i++) {
    const g = wallFromOutline(outline, fh - 0.1, 1 / perim)
    const uv = g.attributes.uv
    for (let k = 0; k < uv.count; k++) uv.setY(k, (floors - 1 - i + uv.getY(k)) / floors)
    wallGeos.push(g)
  }
  const tower = new THREE.Group()
  for (let i = 0; i < floors; i++) {
    const fl = new THREE.Group()
    const twist = THREE.MathUtils.degToRad(i * 1.05)
    fl.rotation.y = twist
    fl.position.y = 3 + i * fh
    const slab = new THREE.Mesh(slabGeo, slabMat)
    slab.castShadow = slab.receiveShadow = true
    const wall = new THREE.Mesh(wallGeos[i], glassMat)
    wall.position.y = 0.1
    wall.castShadow = true
    // vary lit pattern by rotating uv offset per floor
    fl.add(slab, wall)
    tower.add(fl)
  }
  // crown: pool deck + pavilion + fins
  const topY = 3 + floors * fh
  const crown = new THREE.Group()
  crown.position.y = topY
  crown.rotation.y = THREE.MathUtils.degToRad(floors * 1.05)
  const deck = new THREE.Mesh(slabFromOutline(roundedRectPoints(7.2, 5.2, 1.5, 5), 0.25), new THREE.MeshStandardMaterial({ color: '#cdbfa8', roughness: 0.8 }))
  deck.receiveShadow = deck.castShadow = true
  const pool = box(4.6, 0.06, 1.5, new THREE.MeshStandardMaterial({ color: '#3fb3c9', roughness: 0.05, metalness: 0.3, emissive: '#0d5d6e', emissiveIntensity: 0.6 }), 0.4, 0.25, 1.3, false)
  const pav = box(2.4, 1.6, 2.2, new THREE.MeshStandardMaterial({ color: '#2b3a4a', roughness: 0.05, metalness: 0.9, emissive: '#ffb066', emissiveIntensity: 0.18 }), -1.9, 0.25, -0.9)
  const pavRoof = box(3.0, 0.12, 2.8, slabMat, -1.9, 1.85, -0.9)
  const finMat = new THREE.MeshStandardMaterial({ color: '#d9d2c5', roughness: 0.4, metalness: 0.2 })
  crown.add(deck, pool, pav, pavRoof)
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2
    const fin = box(0.05, 1.1, 0.3, finMat, Math.cos(a) * 3.35, 0.25, Math.sin(a) * 2.35)
    fin.rotation.y = -a
    crown.add(fin)
  }
  tower.add(crown)
  // podium
  const podium = box(16, 3, 11, new THREE.MeshStandardMaterial({ color: '#c8bba6', roughness: 0.7 }), 0, 0, 0)
  const podGlass = box(16.2, 1.4, 11.2, new THREE.MeshStandardMaterial({ color: '#1c2734', roughness: 0.05, metalness: 0.9, emissive: '#ffb066', emissiveIntensity: 0.25 }), 0, 0.2, 0)
  tower.add(podium, podGlass)
  root.add(tower)

  // city — clay massing with a fine world-space window grid
  const cityMat = massingMaterial({ wall: '#d6cbbb', glass: '#56606c', lit: 0.1, litIntensity: 0.0, glassAmount: 0.45 })
  const N = Math.round(300 * quality)
  const city = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), cityMat, N)
  const m4 = new THREE.Matrix4()
  let placed = 0
  let guard = 0
  while (placed < N && guard++ < 20000) {
    const x = (r() - 0.5) * 340
    const z = -r() * 240 + 10
    const d = Math.hypot(x, z)
    if (d < 13) continue
    if (z > 0 && Math.abs(x) < 40) continue
    const near = Math.max(0, 1 - d / 45)
    const mid = Math.exp(-Math.abs(d - 95) / 60)
    const h = 2 + Math.pow(r(), 2.8) * (6 + 22 * mid) * (1 - near * 0.6)
    const w = 2.5 + r() * 4.5
    const dd = 2.5 + r() * 4.5
    m4.compose(new THREE.Vector3(x, h / 2, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, (r() - 0.5) * 0.25, 0)), new THREE.Vector3(w, h, dd))
    city.setMatrixAt(placed++, m4)
  }
  city.count = placed
  city.castShadow = quality > 0.6
  city.receiveShadow = true
  root.add(city)
  root.userData.cityMat = cityMat

  // land + water
  const land = new THREE.Mesh(new THREE.PlaneGeometry(420, 240), new THREE.MeshStandardMaterial({ color: '#cdbfa6', roughness: 1 }))
  land.rotation.x = -Math.PI / 2
  land.position.set(0, 0.02, -95)
  land.receiveShadow = true
  root.add(land)
  const promenade = box(300, 0.4, 8, new THREE.MeshStandardMaterial({ color: '#cfc2ab', roughness: 0.9 }), 0, -0.2, 26, false)
  root.add(promenade)
  const w = water({ color: '#22303d' })
  w.mesh.position.y = -0.3
  root.add(w.mesh)

  return {
    root,
    atmosphere: {
      top: '#1b2c47', mid: '#6d7fa0', horizon: '#f3c38b', ground: '#2a2a2e',
      sun: new THREE.Vector3(-0.75, 0.12, -0.65), sunColor: '#ffd29a', fog: '#d9b48c', fogDensity: 0.0042,
      exposure: 0.95, hemi: ['#a9bbdc', '#3a2f25', 0.65], sunInt: 3.2,
    },
    camera: { target: [0, 27, 0], radius: 104, azimuth: 0.32, elevation: 0.07, fov: 34, minEl: -0.02, maxEl: 0.6 },
    hotspots: [
      { id: 'crown', label: 'The Crown', text: 'Rooftop terrace, heated 25 m infinity pool, level 52', pos: [0, topY + 1, 0] },
      { id: 'pent', label: 'Sky Penthouses', text: 'Five crown residences, levels 48–52', pos: [2.6, topY - 3, 1.4] },
      { id: 'twist', label: 'Twisting Façade', text: 'Each floor turns 1.05°, 54° over the full height', pos: [3, 24, 1.6] },
      { id: 'podium', label: 'Garden Podium', text: 'Lobby, concierge and the riverside promenade', pos: [7, 3.2, 4] },
    ],
    tick: (t) => w.tick(t),
  }
}

/* =====================================================================
   WORLD 02 — VILLA AERIS (Mediterranean hilltop, warm sunlight)
   ===================================================================== */
export function villaAeris({ quality = 1 } = {}) {
  const root = new THREE.Group()
  const r = rng(7)
  const hill = (x, z) => 9 * Math.exp(-(x * x + z * z) / 900) + 2.2 * Math.sin(x * 0.05) * Math.cos(z * 0.04) + 1.4 * Math.exp(-((x - 60) ** 2 + (z + 40) ** 2) / 1400) * 6
  const ground = terrain(420, 160, hill, (c, x, y, z) => {
    const d = Math.hypot(x, z)
    const field = Math.sin(x * 0.045 + 1.3) * Math.cos(z * 0.05) // patchwork
    const vine = field > 0.25 && d > 30 && Math.abs(Math.sin(z * 2.4)) > 0.55
    c.set(field > 0.25 ? (vine ? '#6d7a45' : '#8d9358') : field < -0.3 ? '#c7a865' : '#a7a064')
    c.offsetHSL(0, 0, (Math.sin(x * 0.3) * Math.cos(z * 0.2)) * 0.025 + (y - 4) * 0.004)
  })
  root.add(ground)
  const top = hill(0, 0)
  const stone = stoneTexture(3)
  stone.repeat.set(2, 1)
  const wallMat = new THREE.MeshStandardMaterial({ map: stone, roughness: 0.9, color: '#ffffff' })
  const roofMat = new THREE.MeshStandardMaterial({ color: '#b45f3c', roughness: 0.85 })
  const winMat = new THREE.MeshStandardMaterial({ color: '#2a2320', roughness: 0.4, emissive: '#ffb36b', emissiveIntensity: 0.35 })
  const villa = new THREE.Group()
  villa.position.y = top - 0.4
  const wings = [
    [0, 0, 12, 5, 6.5],
    [-8.5, 3, 5, 4, 10],
    [8.5, 3, 5, 4, 10],
    [0, -6, 5, 7.5, 5],
  ]
  for (const [x, z, w, h, d] of wings) {
    villa.add(box(w, h, d, wallMat, x, 0, z))
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 4, 1), roofMat)
    roof.rotation.y = Math.PI / 4
    roof.scale.set(w * 0.74, 1.8, d * 0.74)
    roof.position.set(x, h + 0.9, z)
    roof.castShadow = true
    villa.add(roof)
    // arched windows: dark recesses on long faces
    const nW = Math.max(2, Math.floor(w / 2.2))
    for (let i = 0; i < nW; i++) {
      const wx = x - w / 2 + (i + 0.5) * (w / nW)
      for (const side of [1, -1]) {
        const win = box(0.8, 1.6, 0.08, winMat, wx, h * 0.18, z + side * (d / 2 + 0.02), false)
        villa.add(win)
        if (h > 4.5) villa.add(box(0.8, 1.4, 0.08, winMat, wx, h * 0.6, z + side * (d / 2 + 0.02), false))
      }
    }
  }
  // oak door
  villa.add(box(1.4, 2.6, 0.12, new THREE.MeshStandardMaterial({ color: '#6b4a2c', roughness: 0.7 }), 0, 0, 3.3, false))
  // courtyard pool + terrace
  const terraceMat = new THREE.MeshStandardMaterial({ color: '#e4d6bc', roughness: 0.9 })
  villa.add(box(26, 4.4, 10, new THREE.MeshStandardMaterial({ map: stone, roughness: 0.95 }), 0, -4.4, 10))
  villa.add(box(26, 0.3, 10, terraceMat, 0, -0.3, 10, false))
  villa.add(box(28, 2.2, 22, new THREE.MeshStandardMaterial({ map: stone, roughness: 0.95 }), 0, -2.4, 0))
  villa.add(box(9, 0.1, 3.2, new THREE.MeshStandardMaterial({ color: '#4fb0c0', roughness: 0.04, metalness: 0.2, emissive: '#0e4d58', emissiveIntensity: 0.4 }), 3, 0.02, 11.5, false))
  root.add(villa)

  // cypress drive and olive grove
  const cyp = []
  for (let i = 0; i < 26; i++) {
    const t = i / 25
    const x = 14 + t * 70
    const z = 24 + Math.sin(t * 3) * 10 + t * 30
    for (const s of [-2.2, 2.2]) cyp.push({ p: [x + s * 0.3, hill(x + s * 0.3, z + s), z + s], s: 0.9 + r() * 0.3 })
  }
  for (let i = 0; i < 18; i++) {
    const a = r() * 6.28
    const d = 14 + r() * 12
    cyp.push({ p: [Math.cos(a) * d, hill(Math.cos(a) * d, Math.sin(a) * d), Math.sin(a) * d] })
  }
  root.add(instancedTrees('cypress', cyp, 3))
  const olives = []
  for (let i = 0; i < Math.round(160 * quality); i++) {
    const x = (r() - 0.5) * 120
    const z = 10 + r() * 70
    if (Math.hypot(x, z - 10) < 16) continue
    olives.push({ p: [x, hill(x, z), z], s: 0.7 + r() * 0.5 })
  }
  root.add(instancedTrees('olive', olives, 9))

  return {
    root,
    atmosphere: {
      top: '#4f6f97', mid: '#a9b7c6', horizon: '#f6d2a2', ground: '#6a5a45',
      sun: new THREE.Vector3(0.8, 0.22, 0.4), sunColor: '#ffd9a8', fog: '#e8cfa8', fogDensity: 0.0065,
      exposure: 1.0, hemi: ['#c5d3e6', '#6b5a40', 0.8], sunInt: 3.4,
    },
    camera: { target: [0, top + 1, 4], radius: 50, azimuth: 0.62, elevation: 0.16, fov: 36, minEl: 0.05, maxEl: 0.7 },
    hotspots: [
      { id: 'door', label: 'Oak Front Door', text: 'Three metres of hand-finished oak', pos: [0, top + 1.6, 3.4] },
      { id: 'court', label: 'Courtyard Pool', text: 'Reflecting pool with stepping stones', pos: [3, top + 0.4, 11.5] },
      { id: 'roof', label: 'Terracotta Roofs', text: 'Reclaimed clay tiles over limestone walls', pos: [-8.5, top + 5.8, 3] },
      { id: 'grove', label: 'Olive Grove', text: 'Centuries-old trees, replanted on site', pos: [-18, top - 3, 30] },
    ],
    tick: () => {},
  }
}

/* =====================================================================
   WORLD 03 — WATERFRONT RESIDENCES (glass pavilions on calm water, sunset)
   ===================================================================== */
export function waterfront({ quality = 1 } = {}) {
  const root = new THREE.Group()
  const r = rng(19)
  const w = water({ color: '#2b3a4a', rough: 0.06, repeat: 160 })
  root.add(w.mesh)
  const timber = new THREE.MeshStandardMaterial({ color: '#8a6a48', roughness: 0.8 })
  const frame = new THREE.MeshStandardMaterial({ color: '#d7d0c4', roughness: 0.45, metalness: 0.2 })
  const glass = new THREE.MeshStandardMaterial({ color: '#33475c', roughness: 0.03, metalness: 0.95, transparent: true, opacity: 0.55, envMapIntensity: 1.6 })
  const interior = new THREE.MeshStandardMaterial({ color: '#3a2a1c', emissive: '#ffb571', emissiveIntensity: 1.2, roughness: 1 })
  // shoreline
  const shore = new THREE.Mesh(new THREE.PlaneGeometry(300, 60), new THREE.MeshStandardMaterial({ color: '#b9a888', roughness: 1 }))
  shore.rotation.x = -Math.PI / 2
  shore.position.set(0, 0.4, -40)
  shore.receiveShadow = true
  root.add(shore)
  root.add(box(300, 0.9, 4, new THREE.MeshStandardMaterial({ color: '#cbbd9f', roughness: 0.9 }), 0, -0.5, -10, false))
  // boardwalk + pavilions
  root.add(box(90, 0.25, 2.6, timber, 0, 0.35, -6, false))
  const pavs = []
  for (let i = 0; i < 5; i++) {
    const x = -36 + i * 18
    const z = 4 + (i % 2) * 5
    const g = new THREE.Group()
    g.position.set(x, 0, z)
    g.rotation.y = (r() - 0.5) * 0.2
    // piers
    for (const px of [-4, 4]) for (const pz of [-3, 3]) g.add(box(0.25, 1.2, 0.25, timber, px, -0.8, pz, false))
    g.add(box(10, 0.3, 7.5, timber, 0, 0.35, 0))
    g.add(box(8.4, 0.1, 5.8, interior, 0, 0.65, 0, false))
    const gl = box(8.4, 2.8, 5.8, glass, 0, 0.75, 0, false)
    g.add(gl)
    g.add(box(11.5, 0.22, 8.6, frame, 0, 3.55, 0)) // floating roof
    for (const px of [-4.2, 4.2]) for (const pz of [-2.9, 2.9]) g.add(box(0.12, 2.8, 0.12, frame, px, 0.75, pz))
    // furniture glow silhouettes
    g.add(box(2.4, 0.5, 0.9, new THREE.MeshStandardMaterial({ color: '#efe6d8', roughness: 1 }), -1, 0.75, 0.6, false))
    // jetty
    g.add(box(1.6, 0.2, 7, timber, 0, 0.3, -6.5, false))
    // deck lanterns
    for (let k = 0; k < 3; k++) {
      const l = box(0.18, 0.6, 0.18, new THREE.MeshStandardMaterial({ color: '#222', emissive: '#ffcc88', emissiveIntensity: 2.2 }), 0.7, 0.4, -4 - k * 2.2, false)
      g.add(l)
    }
    root.add(g)
    pavs.push(g)
  }
  // palms and pines on shore
  const trees = []
  for (let i = 0; i < Math.round(40 * quality); i++) trees.push({ p: [(r() - 0.5) * 140, 0.4, -16 - r() * 30], s: 0.9 + r() * 0.5 })
  root.add(instancedTrees('pine', trees, 4))
  // distant city on horizon
  const far = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: '#6d6673', roughness: 1, emissive: '#33252a', emissiveIntensity: 0.3 }), 70)
  const m4 = new THREE.Matrix4()
  for (let i = 0; i < 70; i++) {
    const h = 2 + Math.pow(r(), 2) * 16 + (i === 35 ? 22 : 0)
    m4.compose(new THREE.Vector3(-260 + i * 3.4 + r() * 2, h / 2, -330), new THREE.Quaternion(), new THREE.Vector3(2.5 + r() * 2, h, 3))
    far.setMatrixAt(i, m4)
  }
  root.add(far)
  return {
    root,
    atmosphere: {
      top: '#24345a', mid: '#8b7fa6', horizon: '#f7b27c', ground: '#20232b',
      sun: new THREE.Vector3(-0.9, 0.07, -0.35), sunColor: '#ffbf80', fog: '#d9a888', fogDensity: 0.0032,
      exposure: 0.95, hemi: ['#9aa6c8', '#2b2520', 0.6], sunInt: 2.6,
    },
    camera: { target: [-4, 1.8, 0], radius: 48, azimuth: 0.38, elevation: 0.12, fov: 38, minEl: 0.04, maxEl: 0.55 },
    hotspots: [
      { id: 'pav', label: 'Glass Pavilion', text: 'Floor-to-ceiling glass, 4.2 m floating roof', pos: [0, 3.6, 4] },
      { id: 'terr', label: 'Private Terrace', text: 'Timber decks set 40 cm above the water', pos: [18, 0.6, 9] },
      { id: 'jetty', label: 'Lantern Jetty', text: 'Each residence has its own mooring', pos: [-36, 0.6, -3] },
      { id: 'shore', label: 'Landscaped Shore', text: 'Pine walk, beach club and promenade', pos: [-20, 2, -24] },
    ],
    tick: (t) => {
      w.tick(t)
      pavs.forEach((p, i) => (p.position.y = Math.sin(t * 0.6 + i) * 0.015))
    },
  }
}

/* =====================================================================
   WORLD 04 — HILLSIDE ESTATES (terraced contemporary villas, late afternoon)
   ===================================================================== */
export function hillside({ quality = 1 } = {}) {
  const root = new THREE.Group()
  const r = rng(23)
  const slope = (x, z) => Math.max(0, -z) * 0.42 + 3 * Math.sin(x * 0.04) + 2 * Math.cos(z * 0.06 + x * 0.02)
  root.add(terrain(380, 150, slope, (c, x, y) => {
    const n = Math.sin(x * 0.11) * Math.cos(y * 0.4 + x * 0.05)
    c.set(n > 0.3 ? '#8a8f58' : n < -0.4 ? '#a69a68' : '#7d8a52')
    c.offsetHSL(0, 0, y * 0.003 + Math.sin(x * 0.7 + y) * 0.015)
  }))
  const concrete = new THREE.MeshStandardMaterial({ color: '#eeeae2', roughness: 0.6 })
  const glass = new THREE.MeshStandardMaterial({ color: '#141d27', roughness: 0.04, metalness: 0.95, emissive: '#ffb571', emissiveIntensity: 0.05, envMapIntensity: 1.2 })
  const timber = new THREE.MeshStandardMaterial({ color: '#8b6847', roughness: 0.75 })
  const poolMat = new THREE.MeshStandardMaterial({ color: '#53bfd0', roughness: 0.03, metalness: 0.2, emissive: '#0e5866', emissiveIntensity: 0.4 })
  const villas = [
    [-26, -6], [-4, -2], [20, -8], [-14, -30], [10, -28], [32, -34], [-30, -52], [2, -54],
  ]
  const hs = []
  villas.forEach(([x, z], i) => {
    const y = slope(x, z)
    const g = new THREE.Group()
    g.position.set(x, y, z)
    g.rotation.y = (r() - 0.5) * 0.3
    g.add(box(14, 1.2, 9, new THREE.MeshStandardMaterial({ color: '#b5a68a', roughness: 1 }), 0, -1.2, 0)) // retaining plinth
    g.add(box(12, 3, 7, glass, 0, 0, 0))
    g.add(box(15, 0.4, 9.5, concrete, 0.8, 3, 0.4)) // cantilever roof
    g.add(box(7, 2.8, 6, concrete, -3, 3.4, -0.6)) // upper volume
    g.add(box(7.4, 0.3, 6.6, concrete, -3, 6.2, -0.6))
    g.add(box(6.4, 2.6, 0.12, timber, -3, 3.5, 2.45, false)) // timber screen
    g.add(box(4.2, 0.12, 9, poolMat, 9, 0.1, 0.6, false)) // infinity pool
    g.add(box(4.8, 0.5, 9.6, concrete, 9, -0.4, 0.6, false))
    root.add(g)
    if (i < 3) hs.push([x, y + 4, z])
  })
  const pines = []
  for (let i = 0; i < Math.round(140 * quality); i++) {
    const x = (r() - 0.5) * 160
    const z = 20 - r() * 110
    if (villas.some(([vx, vz]) => Math.hypot(vx - x, vz - z) < 11)) continue
    pines.push({ p: [x, slope(x, z), z], s: 0.9 + r() * 0.8 })
  }
  root.add(instancedTrees('pine', pines, 12))
  const olives = []
  for (let i = 0; i < Math.round(80 * quality); i++) {
    const x = (r() - 0.5) * 120
    const z = 30 - r() * 90
    olives.push({ p: [x, slope(x, z), z], s: 0.5 + r() * 0.5 })
  }
  root.add(instancedTrees('olive', olives, 15))
  // lake in the valley
  const lake = water({ color: '#33505c', size: 600, repeat: 50 })
  lake.mesh.position.set(0, 0.25, 120)
  root.add(lake.mesh)
  return {
    root,
    atmosphere: {
      top: '#3e6593', mid: '#9fb6cc', horizon: '#f2d6ad', ground: '#4d5236',
      sun: new THREE.Vector3(-0.6, 0.32, 0.7), sunColor: '#ffe0b0', fog: '#cfd3c4', fogDensity: 0.0055,
      exposure: 1.0, hemi: ['#cbd8ea', '#4b4a30', 0.85], sunInt: 3.1,
    },
    camera: { target: [0, 9, -24], radius: 72, azimuth: -0.42, elevation: 0.1, fov: 36, minEl: 0.03, maxEl: 0.6 },
    hotspots: [
      { id: 'canti', label: 'Cantilevered Roofs', text: '4 m concrete overhangs shade each terrace', pos: [hs[1][0] + 7, hs[1][1], hs[1][2] + 2] },
      { id: 'pool', label: 'Infinity Pools', text: 'Every estate owns its edge of the view', pos: [hs[0][0] + 9, hs[0][1] - 3.6, hs[0][2]] },
      { id: 'terr', label: 'Terraced Plots', text: 'Eight estates, no view crosses another', pos: [10, slope(10, -28) + 7, -28] },
      { id: 'pine', label: 'Stone-Pine Forest', text: '1,200 trees kept and replanted', pos: [-50, slope(-50, -20) + 4, -20] },
    ],
    tick: (t) => lake.tick(t),
  }
}

/* =====================================================================
   WORLD 05 — PRIVATE VILLAS (cliff-top white villas over the sea, dusk)
   ===================================================================== */
export function privateVillas({ quality = 1 } = {}) {
  const root = new THREE.Group()
  const r = rng(31)
  const cliff = (x, z) => (z < 0 ? 18 + 1.5 * Math.sin(x * 0.08) + Math.max(0, -z) * 0.05 : Math.max(-6, 18 - z * 2.4 + Math.sin(x * 0.2) * 2))
  root.add(terrain(360, 180, cliff, (c, x, y, z) => {
    if (z > 2) c.set('#8c7a66')
    else c.set('#b8a580')
    c.offsetHSL(0, 0, Math.sin(x * 0.4) * 0.02 + (y - 10) * 0.004)
  }))
  const sea = water({ color: '#26324a', rough: 0.1, repeat: 220 })
  sea.mesh.position.y = 0
  root.add(sea.mesh)
  const white = new THREE.MeshStandardMaterial({ color: '#f4efe7', roughness: 0.65 })
  const glass = new THREE.MeshStandardMaterial({ color: '#2a3446', roughness: 0.04, metalness: 0.9, emissive: '#ffc282', emissiveIntensity: 0.75 })
  const poolMat = new THREE.MeshStandardMaterial({ color: '#4cc3d6', roughness: 0.03, emissive: '#1f8ea0', emissiveIntensity: 0.9 })
  const lights = []
  for (let i = 0; i < 6; i++) {
    const x = -50 + i * 20 + (r() - 0.5) * 4
    const z = -6 - (i % 2) * 8
    const g = new THREE.Group()
    g.position.set(x, cliff(x, z), z)
    g.rotation.y = (r() - 0.5) * 0.25
    g.add(box(13, 0.5, 11, white, 0, -0.3, 0))
    g.add(box(10, 3, 4, white, 0, 0.2, -3))
    g.add(box(4, 3, 4, white, -4, 0.2, 1))
    g.add(box(6, 2.6, 0.1, glass, 1.5, 0.3, -0.98, false))
    g.add(box(0.1, 2.6, 3.6, glass, -1.95, 0.3, 1, false))
    g.add(box(11, 0.25, 5.2, white, 0.2, 3.2, -3))
    g.add(box(6, 0.12, 3, poolMat, 3, 0.2, 3.2, false))
    for (let k = 0; k < 2; k++) {
      const lamp = box(0.2, 0.5, 0.2, new THREE.MeshStandardMaterial({ color: '#111', emissive: '#ffd39a', emissiveIntensity: 3 }), -5.5 + k * 11, 0.2, 5, false)
      g.add(lamp)
    }
    root.add(g)
    lights.push(g)
  }
  const palms = []
  for (let i = 0; i < Math.round(46 * quality); i++) {
    const x = (r() - 0.5) * 150
    const z = -2 - r() * 22
    if (lights.some((g) => Math.hypot(g.position.x - x, g.position.z - z) < 8)) continue
    palms.push({ p: [x, cliff(x, z), z], s: 0.8 + r() * 0.5 })
  }
  root.add(instancedTrees('palm', palms, 21))
  return {
    root,
    atmosphere: {
      top: '#2a2f55', mid: '#9a86b0', horizon: '#f4a98a', ground: '#1d1f2c',
      sun: new THREE.Vector3(-0.95, 0.06, 0.3), sunColor: '#ffae86', fog: '#c895a0', fogDensity: 0.0038,
      exposure: 0.9, hemi: ['#a6a6d6', '#3a2c2c', 0.7], sunInt: 2.0,
    },
    camera: { target: [0, 16, 2], radius: 64, azimuth: Math.PI - 0.5, elevation: 0.26, fov: 36, minEl: 0.03, maxEl: 0.6 },
    hotspots: [
      { id: 'pool', label: 'Cliff-edge Pool', text: 'Salt-water, heated, facing due west', pos: [lights[2].position.x + 3, lights[2].position.y + 0.6, lights[2].position.z + 3] },
      { id: 'court', label: 'Private Courtyard', text: 'Every villa wraps a walled garden', pos: [lights[3].position.x - 4, lights[3].position.y + 3.4, lights[3].position.z + 1] },
      { id: 'roof', label: 'Lime-washed Walls', text: 'Hand-applied lime plaster, cool in summer', pos: [lights[1].position.x, lights[1].position.y + 3.6, lights[1].position.z - 3] },
      { id: 'sea', label: 'Sea Steps', text: 'Carved path down to a private cove', pos: [10, 6, 6] },
    ],
    tick: (t) => sea.tick(t),
  }
}

/* =====================================================================
   WORLD 06 — SKY PENTHOUSES (the tower crown at blue hour)
   ===================================================================== */
export function penthouse({ quality = 1 } = {}) {
  const base = skyTower({ quality })
  const root = base.root
  // switch to night: brighten interiors, darken city, add light points
  root.traverse((o) => {
    if (o.material && o.material.emissiveMap) o.material.emissiveIntensity = 2.6
  })
  const cm = root.userData.cityMat
  cm.color.set('#2b303b')
  cm.userData.u.uLit.value = 0.22
  cm.userData.u.uLitI.value = 1.3
  cm.userData.u.uGlass.value.set('#10151d')
  const r = rng(99)
  const N = Math.round(1600 * quality)
  const pts = new Float32Array(N * 3)
  const col = new Float32Array(N * 3)
  const c = new THREE.Color()
  for (let i = 0; i < N; i++) {
    pts[i * 3] = (r() - 0.5) * 300
    pts[i * 3 + 1] = 0.5 + Math.pow(r(), 3) * 30
    pts[i * 3 + 2] = 25 - r() * 200
    c.set(r() > 0.3 ? '#ffc98a' : '#cfe0ff')
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pts, 3))
  g.setAttribute('color', new THREE.BufferAttribute(col, 3))
  const p = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.45, vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false }))
  root.add(p)
  const topY = 3 + 52 * 0.92
  return {
    ...base,
    atmosphere: {
      top: '#070d1c', mid: '#1c2d4f', horizon: '#c9805e', ground: '#05070d',
      sun: new THREE.Vector3(-0.8, 0.015, -0.6), sunColor: '#ff9a6a', fog: '#1c2438', fogDensity: 0.0048,
      exposure: 1.05, hemi: ['#4a5d8a', '#0b0a10', 0.45], sunInt: 0.6,
    },
    camera: { target: [0, topY - 4, 0], radius: 34, azimuth: 0.7, elevation: 0.16, fov: 38, minEl: -0.1, maxEl: 0.9 },
    hotspots: [
      { id: 'pool', label: 'Crown Pool', text: '25 m, heated, lit from below', pos: [0.4, topY + 0.5, 1.3] },
      { id: 'pav', label: 'Sky Pavilion', text: 'Glass lounge opening onto the deck', pos: [-1.9, topY + 1.4, -0.9] },
      { id: 'res', label: 'Penthouse Floors', text: 'Levels 48–52, one residence per floor', pos: [3.1, topY - 2.6, 0.6] },
      { id: 'view', label: '360° Views', text: 'Bay to the south, valley to the west', pos: [-3.4, topY - 4.5, 1.5] },
    ],
  }
}

export const WORLDS = { tower: skyTower, villa: villaAeris, waterfront, hillside, privateVillas, penthouse }

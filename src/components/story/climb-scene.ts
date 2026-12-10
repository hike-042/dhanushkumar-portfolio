import * as THREE from 'three'

/* The climb: a night mountain, and a low-poly Dhanush built from primitives
   whose whole pose is a pure function of story progress p (0..1), so the
   scene scrubs forward and backward with the page scroll. */

export const H = 22 // cliff height (world units)
const WALL_X = 0 // the climbing face is the plane x = 0
const HANG_X = -0.42 // body distance from the wall while climbing

// Story path: each segment maps a slice of p to a motion.
export const SEG = {
  walk: [0, 0.14],
  climb1: [0.14, 0.34],
  slip: [0.34, 0.44],
  climb2: [0.44, 0.6],
  climb3: [0.6, 0.74],
  climb4: [0.74, 0.86],
  mantle: [0.86, 0.92],
  summit: [0.92, 1],
} as const
const Y1 = 6.2 // top of first pitch
const YS = 4.4 // where the slip stops
const Y2 = 11
const Y3 = 16
const Y4 = H - 0.9

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v))
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const ease = (t: number) => t * t * (3 - 2 * t)
const local = (p: number, [a, b]: readonly [number, number]) => clamp((p - a) / (b - a))

const COLORS = {
  skin: 0x8d5a3b,
  hair: 0x16110d,
  jacket: 0x2f9e6a,
  pants: 0x1d2430,
  shoes: 0xe8e4da,
  rock: 0x5b625d,
  rockDark: 0x3f4541,
  ground: 0x26362c,
  accent: 0x4ade80,
}

interface Rig {
  root: THREE.Group
  hips: THREE.Group
  torso: THREE.Group
  head: THREE.Group
  shL: THREE.Group; elL: THREE.Group
  shR: THREE.Group; elR: THREE.Group
  hipL: THREE.Group; knL: THREE.Group
  hipR: THREE.Group; knR: THREE.Group
  lamp: THREE.PointLight
}

function mat(color: number, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0.05, flatShading: true, ...extra })
}

function limb(len: number, r: number, m: THREE.Material) {
  const g = new THREE.Group()
  const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(r, len - r * 2, 3, 8), m)
  mesh.position.y = -len / 2
  mesh.castShadow = true
  g.add(mesh)
  return g
}

function buildRig(): Rig {
  const skin = mat(COLORS.skin)
  const jacket = mat(COLORS.jacket)
  const pants = mat(COLORS.pants)
  const root = new THREE.Group()
  const hips = new THREE.Group()
  hips.position.y = 0.95
  root.add(hips)

  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.16, 0.2), pants)
  hips.add(pelvis)

  const torso = new THREE.Group()
  hips.add(torso)
  const chest = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.32, 3, 10), jacket)
  chest.position.y = 0.3
  chest.scale.set(1.05, 1, 0.75)
  chest.castShadow = true
  torso.add(chest)
  // backpack and a stripe in the accent colour
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.32, 0.12), mat(0x1a1f1c))
  pack.position.set(0, 0.32, -0.17)
  torso.add(pack)
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.035, 0.27), mat(COLORS.accent, { emissive: COLORS.accent, emissiveIntensity: 0.6 }))
  stripe.position.y = 0.38
  torso.add(stripe)

  const head = new THREE.Group()
  head.position.y = 0.68
  torso.add(head)
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.1, 8), skin)
  neck.position.y = -0.05
  head.add(neck)
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), skin)
  skull.position.y = 0.1
  skull.scale.set(0.95, 1.08, 1)
  skull.castShadow = true
  head.add(skull)
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.152, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), mat(COLORS.hair))
  hair.position.y = 0.13
  hair.rotation.x = -0.25
  head.add(hair)
  const beard = new THREE.Mesh(new THREE.SphereGeometry(0.128, 12, 8, 0, Math.PI * 2, Math.PI * 0.55, Math.PI * 0.4), mat(COLORS.hair))
  beard.position.set(0, 0.075, 0.012)
  head.add(beard)
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.05, 6), skin)
  nose.rotation.x = Math.PI / 2
  nose.position.set(0, 0.1, 0.145)
  head.add(nose)
  // head torch, with a real light
  const torch = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 10), mat(0xfff6d8, { emissive: 0xfff2c4, emissiveIntensity: 2 }))
  torch.rotation.x = Math.PI / 2
  torch.position.set(0, 0.2, 0.15)
  head.add(torch)
  const lamp = new THREE.PointLight(0xffe7b0, 3, 7, 1.6)
  lamp.position.set(0, 0.2, 0.35)
  head.add(lamp)

  const arm = (side: 1 | -1) => {
    const sh = limb(0.3, 0.055, jacket)
    sh.position.set(0.22 * side, 0.52, 0)
    torso.add(sh)
    const el = limb(0.28, 0.048, skin)
    el.position.y = -0.3
    sh.add(el)
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), skin)
    hand.position.y = -0.3
    el.add(hand)
    return [sh, el] as const
  }
  const leg = (side: 1 | -1) => {
    const hip = limb(0.45, 0.075, pants)
    hip.position.set(0.1 * side, -0.04, 0)
    hips.add(hip)
    const kn = limb(0.44, 0.065, pants)
    kn.position.y = -0.45
    hip.add(kn)
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.24), mat(COLORS.shoes))
    foot.position.set(0, -0.47, 0.05)
    foot.castShadow = true
    kn.add(foot)
    return [hip, kn] as const
  }
  const [shL, elL] = arm(1)
  const [shR, elR] = arm(-1)
  const [hipL, knL] = leg(1)
  const [hipR, knR] = leg(-1)
  return { root, hips, torso, head, shL, elL, shR, elR, hipL, knL, hipR, knR, lamp }
}

function resetPose(r: Rig) {
  for (const g of [r.hips, r.torso, r.head, r.shL, r.elL, r.shR, r.elR, r.hipL, r.knL, r.hipR, r.knR]) g.rotation.set(0, 0, 0)
  r.hips.position.y = 0.95
}

// ── Poses ────────────────────────────────────────────────────
function walkPose(r: Rig, phase: number, amt = 1) {
  const s = Math.sin(phase)
  r.hipL.rotation.x = -s * 0.55 * amt
  r.hipR.rotation.x = s * 0.55 * amt
  r.knL.rotation.x = Math.max(0, s) * 0.8 * amt
  r.knR.rotation.x = Math.max(0, -s) * 0.8 * amt
  r.shL.rotation.x = s * 0.45 * amt
  r.shR.rotation.x = -s * 0.45 * amt
  r.elL.rotation.x = -0.35 * amt
  r.elR.rotation.x = -0.35 * amt
  r.hips.position.y = 0.95 + Math.abs(Math.cos(phase)) * 0.04 * amt
  r.torso.rotation.x = 0.06 * amt
}

function climbPose(r: Rig, phase: number) {
  const s = Math.sin(phase)
  // arms reach up the wall in turn, legs push in turn
  r.shL.rotation.x = -2.55 - s * 0.45
  r.shR.rotation.x = -2.55 + s * 0.45
  r.shL.rotation.z = 0.18
  r.shR.rotation.z = -0.18
  r.elL.rotation.x = -0.35 - Math.max(0, s) * 0.9
  r.elR.rotation.x = -0.35 - Math.max(0, -s) * 0.9
  r.hipL.rotation.x = -0.75 + s * 0.55
  r.hipR.rotation.x = -0.75 - s * 0.55
  r.hipL.rotation.z = 0.12
  r.hipR.rotation.z = -0.12
  r.knL.rotation.x = 1.15 - s * 0.45
  r.knR.rotation.x = 1.15 + s * 0.45
  r.torso.rotation.x = 0.12
  r.head.rotation.x = -0.35 // looking up the wall
}

function slipPose(r: Rig, fall: number, hang: number, t: number) {
  // fall: 0..1 while dropping (arms flail), hang: 0..1 recovering on one hand
  const flail = Math.sin(t * 18) * 0.35 * fall
  r.shL.rotation.x = lerp(-2.4, -2.95, hang) + flail
  r.shR.rotation.x = lerp(-1.6, -2.3, hang) - flail
  r.shL.rotation.z = lerp(0.6, 0.12, hang)
  r.shR.rotation.z = lerp(-0.9, -0.3, hang)
  r.elL.rotation.x = lerp(-0.2, -0.05, hang)
  r.elR.rotation.x = lerp(-0.2, -0.9, hang)
  r.hipL.rotation.x = lerp(0.1, -0.5, hang) + flail * 0.6
  r.hipR.rotation.x = lerp(-0.25, -0.9, hang) - flail * 0.6
  r.knL.rotation.x = lerp(0.3, 0.9, hang)
  r.knR.rotation.x = lerp(0.5, 1.3, hang)
  r.torso.rotation.x = lerp(-0.2, 0.1, hang)
  r.torso.rotation.z = Math.sin(t * 2.2) * 0.08 * (1 - hang * 0.6)
  r.head.rotation.x = lerp(0.3, -0.4, hang)
}

function summitPose(r: Rig, raise: number, t: number) {
  const breathe = Math.sin(t * 1.8) * 0.03
  r.shL.rotation.x = lerp(0.1, -2.75, raise) + breathe
  r.shR.rotation.x = lerp(-0.1, -2.75, raise) + breathe
  r.shL.rotation.z = lerp(0.1, 0.45, raise)
  r.shR.rotation.z = lerp(-0.1, -0.45, raise)
  r.elL.rotation.x = lerp(-0.2, -0.1, raise)
  r.elR.rotation.x = lerp(-0.2, -0.1, raise)
  r.head.rotation.x = lerp(0, -0.25, raise)
  r.torso.rotation.x = lerp(0.05, -0.08, raise)
}

// ── World ────────────────────────────────────────────────────
function noise(x: number, y: number) {
  return Math.sin(x * 1.7 + y * 0.9) * 0.5 + Math.sin(x * 0.6 - y * 2.3) * 0.3 + Math.sin(x * 3.1 + y * 1.3) * 0.2
}

function buildMountain() {
  const g = new THREE.Group()
  // Cliff body: an extruded profile, a near-vertical face at x = 0 and a plateau on top.
  const s = new THREE.Shape()
  s.moveTo(WALL_X, -0.5)
  for (let y = 0; y <= H; y += 1.1) s.lineTo(WALL_X + 0.12 * noise(y, 0.3) + 0.05, y)
  s.lineTo(0.4, H + 0.15)
  s.lineTo(4.5, H + 0.35)
  s.lineTo(7.5, H - 1.2)
  s.lineTo(11, H - 6)
  s.lineTo(17, H - 14)
  s.lineTo(24, -0.5)
  s.lineTo(WALL_X, -0.5)
  const body = new THREE.ExtrudeGeometry(s, { depth: 10, bevelEnabled: false, steps: 24 })
  body.translate(0, 0, -5)
  // Roughen the side faces a little, away from the climbing line.
  const pos = body.attributes.position as THREE.BufferAttribute
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i)
    if (Math.abs(z) > 1.2 && x > 0.3) pos.setX(i, x + noise(y * 0.4, z) * 0.6)
    else if (x < 0.3 && y > 0.2 && y < H) {
      // facet the climbing face; keep the line itself fairly flat
      const amp = Math.abs(z) < 0.8 ? 0.05 : 0.22
      pos.setX(i, x + noise(y * 1.3, z * 1.7) * amp)
    }
  }
  body.computeVertexNormals()
  const rock = new THREE.Mesh(body, mat(COLORS.rock, { roughness: 0.95 }))
  rock.receiveShadow = true
  g.add(rock)

  // Boulders scattered on the face and the base.
  const boulderGeo = new THREE.DodecahedronGeometry(1, 0)
  const bm = mat(COLORS.rockDark, { roughness: 1 })
  const rnd = (i: number) => (Math.sin(i * 127.1) * 43758.5453) % 1
  for (let i = 0; i < 46; i++) {
    const b = new THREE.Mesh(boulderGeo, bm)
    const onFace = i < 26
    const y = onFace ? Math.abs(rnd(i)) * H : 0
    const z = onFace ? (rnd(i + 7) * 2 - 1) * 4.5 : (rnd(i + 3) * 2 - 1) * 4
    if (onFace && Math.abs(z) < 0.9) continue // keep the climbing line clear
    const sc = onFace ? 0.25 + Math.abs(rnd(i + 2)) * 0.45 : 0.3 + Math.abs(rnd(i + 5)) * 0.8
    b.scale.set(sc, sc * 0.8, sc)
    b.position.set(onFace ? WALL_X - 0.05 : -1 - Math.abs(rnd(i + 9)) * 9, y + (onFace ? 0 : sc * 0.4), z)
    b.rotation.set(rnd(i) * 3, rnd(i + 1) * 3, 0)
    b.castShadow = true
    g.add(b)
  }

  // Milestone ledges with a glowing lip on the climbing line.
  const glow = mat(COLORS.accent, { emissive: COLORS.accent, emissiveIntensity: 1.4 })
  for (const y of [Y1, Y2, Y3, Y4 + 0.2]) {
    const ledge = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.14, 1.4), mat(COLORS.rockDark))
    ledge.position.set(WALL_X - 0.12, y - 0.2, 1.05)
    ledge.castShadow = true
    g.add(ledge)
    const lip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.03, 1.3), glow)
    lip.position.set(WALL_X - 0.33, y - 0.13, 1.05)
    g.add(lip)
    const pl = new THREE.PointLight(COLORS.accent, 1.6, 3.5, 2)
    pl.position.set(WALL_X - 0.6, y, 1.2)
    g.add(pl)
  }
  // Hand and foot holds up the line, in a lighter stone.
  const holdM = mat(0x8a8f86, { roughness: 0.9 })
  const holdGeo = new THREE.DodecahedronGeometry(0.09, 0)
  for (let y = 0.5, i = 0; y < H - 0.4; y += 0.42, i++) {
    const h = new THREE.Mesh(holdGeo, holdM)
    h.position.set(WALL_X - 0.04, y, (i % 2 ? 0.26 : -0.26) + Math.sin(i * 2.3) * 0.08)
    h.scale.set(0.8, 0.6 + Math.abs(Math.sin(i)) * 0.5, 1.1)
    h.rotation.set(i, i * 0.7, 0)
    h.castShadow = true
    g.add(h)
  }
  return g
}

function buildFlag() {
  const g = new THREE.Group()
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.6, 6), mat(0xd9d4c7))
  pole.position.y = 0.8
  g.add(pole)
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.42, 8, 1), mat(COLORS.accent, { side: THREE.DoubleSide, emissive: COLORS.accent, emissiveIntensity: 0.35 }))
  cloth.position.set(0.36, 1.35, 0)
  g.add(cloth)
  return { g, cloth }
}

function buildSky(scene: THREE.Scene) {
  // Stars
  const n = 900
  const pts = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) {
    const r = 80
    const th = Math.random() * Math.PI * 2
    const ph = Math.random() * Math.PI * 0.45
    pts[i * 3] = Math.cos(th) * Math.sin(ph) * r
    pts[i * 3 + 1] = Math.cos(ph) * r * 0.7 + 10
    pts[i * 3 + 2] = -Math.abs(Math.sin(th) * Math.sin(ph) * r) - 20
  }
  const sg = new THREE.BufferGeometry()
  sg.setAttribute('position', new THREE.BufferAttribute(pts, 3))
  scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.18, sizeAttenuation: true, transparent: true, opacity: 0.8 })))
  // Moon
  const moon = new THREE.Mesh(new THREE.SphereGeometry(2.2, 20, 16), new THREE.MeshBasicMaterial({ color: 0xf4efe0 }))
  moon.position.set(-22, 30, -55)
  scene.add(moon)
  // Distant ranges
  const far = mat(0x111a16, { roughness: 1 })
  const far2 = mat(0x0d1411, { roughness: 1 })
  for (let i = 0; i < 14; i++) {
    const h = 8 + ((i * 37) % 11) * 1.6
    const c = new THREE.Mesh(new THREE.ConeGeometry(6 + (i % 4) * 2, h, 5), i % 2 ? far : far2)
    c.position.set(-40 + i * 7.5, h / 2 - 1, -30 - (i % 3) * 8)
    c.rotation.y = i
    scene.add(c)
  }
  // A second, taller peak in the distance: "the next one is already in view".
  const next = new THREE.Mesh(new THREE.ConeGeometry(9, 40, 6), mat(0x16241d, { roughness: 1 }))
  next.position.set(38, 19, -42)
  scene.add(next)
  const snow = new THREE.Mesh(new THREE.ConeGeometry(2.6, 7, 6), mat(0xdfe8e2))
  snow.position.set(38, 36.3, -42)
  scene.add(snow)
}

export interface ClimbScene {
  setProgress: (p: number) => void
  resize: () => void
  dispose: () => void
}

export function createClimbScene(canvas: HTMLCanvasElement): ClimbScene {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.35

  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0x070b0a)
  scene.fog = new THREE.Fog(0x070b0a, 26, 85)

  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 200)

  scene.add(new THREE.HemisphereLight(0xa9c2d6, 0x18241c, 1.25))
  const fill = new THREE.DirectionalLight(0x9ab0ff, 0.7)
  fill.position.set(-10, 6, 14)
  scene.add(fill)
  const moonLight = new THREE.DirectionalLight(0xd2deff, 2.4)
  moonLight.position.set(-14, 30, 18)
  moonLight.castShadow = true
  moonLight.shadow.mapSize.set(1024, 1024)
  const sc = moonLight.shadow.camera
  sc.left = -14; sc.right = 14; sc.top = 14; sc.bottom = -14; sc.near = 1; sc.far = 80
  scene.add(moonLight)
  scene.add(moonLight.target)

  buildSky(scene)
  scene.add(buildMountain())

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 30, 40, 12), mat(COLORS.ground, { roughness: 1 }))
  ground.rotation.x = -Math.PI / 2
  ground.position.set(-16, 0, 0)
  const gp = ground.geometry.attributes.position as THREE.BufferAttribute
  for (let i = 0; i < gp.count; i++) {
    const x = gp.getX(i), y = gp.getY(i)
    if (Math.abs(y) > 2) gp.setZ(i, noise(x * 0.3, y * 0.3) * 0.25)
  }
  ground.geometry.computeVertexNormals()
  ground.receiveShadow = true
  scene.add(ground)
  // trail of stones toward the wall
  const stoneM = mat(0x56605a)
  for (let i = 0; i < 16; i++) {
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.05, 6), stoneM)
    st.position.set(-13 + i * 0.8, 0.02, (i % 2 ? 0.18 : -0.18))
    st.receiveShadow = true
    scene.add(st)
  }
  // base camp tent
  const tent = new THREE.Mesh(new THREE.ConeGeometry(0.9, 1.1, 4), mat(0xb4552f, { emissive: 0x3a1206, emissiveIntensity: 0.4 }))
  tent.position.set(-13.5, 0.55, -1.6)
  tent.rotation.y = Math.PI / 4
  scene.add(tent)
  const fire = new THREE.PointLight(0xff8a3c, 4, 6, 1.8)
  fire.position.set(-12.4, 0.4, -0.6)
  scene.add(fire)
  const ember = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), mat(0xff7a2c, { emissive: 0xff5a10, emissiveIntensity: 2 }))
  ember.position.set(-12.4, 0.15, -0.6)
  scene.add(ember)

  const rig = buildRig()
  rig.root.traverse(o => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true })
  scene.add(rig.root)

  const flag = buildFlag()
  flag.g.position.set(3.2, H + 0.3, -0.4)
  scene.add(flag.g)

  let target = 0
  let shown = 0
  let raf = 0
  let visible = true
  const t0 = performance.now()
  const camPos = new THREE.Vector3()
  const camLook = new THREE.Vector3()

  const pose = (p: number, t: number) => {
    resetPose(rig)
    const R = rig.root
    R.rotation.set(0, Math.PI / 2, 0) // facing +x, toward the wall
    let x = HANG_X
    let y = 0
    let focusY = 1.2

    if (p < SEG.walk[1]) {
      const k = local(p, SEG.walk)
      x = lerp(-12.4, HANG_X - 0.05, ease(k))
      walkPose(rig, x * 3.2, k < 0.98 ? 1 : 0)
      if (k < 0.04) R.rotation.y = lerp(0.6, Math.PI / 2, k / 0.04)
    } else if (p < SEG.climb1[1]) {
      const k = local(p, SEG.climb1)
      y = lerp(0, Y1, ease(k))
      climbPose(rig, y * 2.4)
    } else if (p < SEG.slip[1]) {
      const k = local(p, SEG.slip)
      const fall = clamp(k / 0.35)
      y = lerp(Y1, YS, ease(fall))
      const hang = clamp((k - 0.35) / 0.65)
      slipPose(rig, fall < 1 ? 1 - hang : 0, ease(hang), t)
      x = HANG_X - 0.12 * (1 - hang) - Math.sin(fall * Math.PI) * 0.25
    } else if (p < SEG.climb4[1]) {
      const seg = p < SEG.climb2[1] ? SEG.climb2 : p < SEG.climb3[1] ? SEG.climb3 : SEG.climb4
      const [ya, yb] = p < SEG.climb2[1] ? [YS, Y2] : p < SEG.climb3[1] ? [Y2, Y3] : [Y3, Y4]
      const k = local(p, seg)
      y = lerp(ya, yb, ease(k))
      climbPose(rig, y * 2.4)
    } else if (p < SEG.mantle[1]) {
      const k = ease(local(p, SEG.mantle))
      // pull up over the lip, then step onto the plateau
      y = lerp(Y4, H + 0.15, k)
      x = lerp(HANG_X, 0.55, clamp((k - 0.5) / 0.5))
      climbPose(rig, y * 2.4)
      const up = clamp((k - 0.45) / 0.55)
      rig.hipL.rotation.x = lerp(rig.hipL.rotation.x, -1.6, up)
      rig.knL.rotation.x = lerp(rig.knL.rotation.x, 1.9, up)
      rig.torso.rotation.x = lerp(0.12, 0.5, Math.sin(up * Math.PI))
    } else {
      const k = local(p, SEG.summit)
      const walk = clamp(k / 0.45)
      y = H + 0.15
      x = lerp(0.55, 2.4, ease(walk))
      if (walk < 1) walkPose(rig, x * 3.2, 1)
      const turn = ease(clamp((k - 0.4) / 0.2))
      R.rotation.y = lerp(Math.PI / 2, 0.15, turn) // turn to face the view
      summitPose(rig, ease(clamp((k - 0.55) / 0.35)), t)
    }

    // idle breath on every pose
    rig.torso.rotation.x += Math.sin(t * 2) * 0.015
    R.position.set(x, y, 0)
    focusY = y + 1.1

    // flag rises at the summit
    const fk = ease(clamp((p - 0.95) / 0.05))
    flag.g.scale.setScalar(Math.max(0.001, fk))
    const cp = flag.cloth.geometry.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < cp.count; i++) {
      const vx = cp.getX(i)
      cp.setZ(i, Math.sin(vx * 7 - t * 5) * 0.05 * (vx + 0.35))
    }
    cp.needsUpdate = true

    // Camera: side-on while walking, three-quarter while climbing, wide at the top.
    const climbing = clamp((p - 0.1) / 0.08)
    const top = ease(clamp((p - 0.88) / 0.1))
    const aspect = camera.aspect
    const narrow = aspect < 0.8 ? 1 : 0 // phones: pull back so the climber fits
    const ox = lerp(lerp(-1.2, -4.2, climbing), -5.5, top)
    const oy = lerp(lerp(1.1, 0.2, climbing), 1.4, top)
    const oz = lerp(lerp(7.5, 6.2, climbing), 11, top) + narrow * 3
    camPos.set(x + ox, focusY + oy, oz)
    camLook.set(x + lerp(0.6, 1.2, climbing) + top * 1.5, focusY + lerp(0, 0.6, climbing) - top * 0.4, 0)
    camera.position.copy(camPos)
    camera.lookAt(camLook)
    moonLight.target.position.set(x, y, 0)
    moonLight.position.set(x - 14, y + 30, 18)
    fire.intensity = 3.6 + Math.sin(t * 13) * 0.6 + Math.sin(t * 7.3) * 0.4
  }

  let last = performance.now()
  const frame = () => {
    raf = 0
    const now = performance.now()
    const dt = Math.min(0.1, (now - last) / 1000)
    last = now
    shown += (target - shown) * (1 - Math.exp(-dt * 7))
    if (Math.abs(target - shown) < 0.0002) shown = target
    const t = (performance.now() - t0) / 1000
    pose(shown, t)
    renderer.render(scene, camera)
    if (visible) raf = requestAnimationFrame(frame)
  }

  const resize = () => {
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.fov = w / h < 0.8 ? 55 : 42
    camera.updateProjectionMatrix()
  }

  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting
    if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(frame) }
  })
  io.observe(canvas)
  resize()
  raf = requestAnimationFrame(frame)

  return {
    setProgress: p => { target = clamp(p) },
    resize,
    dispose: () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      scene.traverse(o => {
        const m = o as THREE.Mesh
        m.geometry?.dispose()
        const mm = m.material as THREE.Material | THREE.Material[] | undefined
        if (Array.isArray(mm)) mm.forEach(x => x.dispose())
        else mm?.dispose()
      })
      renderer.dispose()
    },
  }
}

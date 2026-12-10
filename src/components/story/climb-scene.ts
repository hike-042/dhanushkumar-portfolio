import * as THREE from 'three'

/* The climb, as a team. A night mountain and a cast of low-poly people built
   from primitives. Everyone's pose is a pure function of story progress
   p (0..1), so the scene scrubs forward and backward with the page scroll.

   Dhanush (green jacket, head torch) walks out of base camp with a belayer,
   climbs on her rope, slips and is caught, pulls a student up to a ledge,
   builds a camp there with the organisers, climbs beside a teammate, and at
   the top rigs a pulley that lifts the rest of the team up to stand with him. */

export const H = 22 // cliff height (world units)
const HANG_X = -0.42 // body distance from the wall while climbing
const Y1 = 6.2 // top of first pitch (belay anchor)
const YS = 4.4 // where the slip is caught
const Y2 = 11 // the camp ledge
const Y3 = 16
const Y4 = H - 0.9
const CAMP_Z = 1.7 // centre of the camp ledge and of the pulley line
const LIFT_X = -0.95 // pulley platform x (hangs off the face)
const A_Z = -0.95 // teammate's climbing line

export const SEG = {
  talk: [0, 0.03],
  walk: [0.03, 0.12],
  climb1: [0.12, 0.28],
  slip: [0.28, 0.36],
  shadow: [0.36, 0.45],
  climb2: [0.45, 0.53],
  pull: [0.53, 0.59],
  camp: [0.59, 0.65],
  climb3: [0.65, 0.75],
  climb4: [0.75, 0.85],
  mantle: [0.85, 0.89],
  hoist: [0.89, 0.96],
  end: [0.96, 1],
} as const
const SH = { x: -0.5, y: YS + 0.3, z: -1.5 } // the quiet ledge nobody sees
const PEAK_YAW = Math.atan2(36, -44) // facing the next, taller peak

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v))
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const ease = (t: number) => t * t * (3 - 2 * t)
const local = (p: number, [a, b]: readonly [number, number]) => clamp((p - a) / (b - a))
const topY = (x: number) => H + 0.15 + clamp((x - 0.4) / 4.1) * 0.2
const yawTo = (dx: number, dz: number) => Math.atan2(dx, dz)

const COLORS = {
  rock: 0x5b625d,
  rockDark: 0x3f4541,
  ground: 0x26362c,
  accent: 0x4ade80,
}

function mat(color: number, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0.05, flatShading: true, ...extra })
}

// ── People ───────────────────────────────────────────────────
interface Look {
  jacket: number; pants: number; skin: number; hair: number
  beard?: boolean; bun?: boolean; helmet?: number; lamp?: boolean; pack?: boolean; stripe?: boolean
}

interface Rig {
  root: THREE.Group
  hips: THREE.Group
  torso: THREE.Group
  head: THREE.Group
  shL: THREE.Group; elL: THREE.Group; handL: THREE.Mesh
  shR: THREE.Group; elR: THREE.Group; handR: THREE.Mesh
  hipL: THREE.Group; knL: THREE.Group
  hipR: THREE.Group; knR: THREE.Group
}

function limb(len: number, r: number, m: THREE.Material) {
  const g = new THREE.Group()
  const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(r, len - r * 2, 3, 8), m)
  mesh.position.y = -len / 2
  g.add(mesh)
  return g
}

function buildRig(look: Look): Rig {
  const skin = mat(look.skin)
  const jacket = mat(look.jacket)
  const pants = mat(look.pants)
  const hairM = mat(look.hair)
  const root = new THREE.Group()
  const hips = new THREE.Group()
  hips.position.y = 0.95
  root.add(hips)
  hips.add(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.16, 0.2), pants))

  const torso = new THREE.Group()
  hips.add(torso)
  const chest = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.32, 3, 10), jacket)
  chest.position.y = 0.3
  chest.scale.set(1.05, 1, 0.75)
  torso.add(chest)
  if (look.pack) {
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.32, 0.12), mat(0x1a1f1c))
    pack.position.set(0, 0.32, -0.17)
    torso.add(pack)
  }
  if (look.stripe) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.035, 0.27), mat(COLORS.accent, { emissive: COLORS.accent, emissiveIntensity: 0.6 }))
    stripe.position.y = 0.38
    torso.add(stripe)
  }

  const head = new THREE.Group()
  head.position.y = 0.68
  torso.add(head)
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.1, 8), skin)
  neck.position.y = -0.05
  head.add(neck)
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), skin)
  skull.position.y = 0.1
  skull.scale.set(0.95, 1.08, 1)
  head.add(skull)
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.152, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), look.helmet ? mat(look.helmet) : hairM)
  hair.position.y = 0.13
  hair.rotation.x = -0.25
  head.add(hair)
  if (look.bun) {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), hairM)
    bun.position.set(0, 0.16, -0.15)
    head.add(bun)
  }
  if (look.beard) {
    const beard = new THREE.Mesh(new THREE.SphereGeometry(0.128, 12, 8, 0, Math.PI * 2, Math.PI * 0.55, Math.PI * 0.4), hairM)
    beard.position.set(0, 0.075, 0.012)
    head.add(beard)
  }
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.05, 6), skin)
  nose.rotation.x = Math.PI / 2
  nose.position.set(0, 0.1, 0.145)
  head.add(nose)
  if (look.lamp) {
    const torch = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 10), mat(0xfff6d8, { emissive: 0xfff2c4, emissiveIntensity: 2 }))
    torch.rotation.x = Math.PI / 2
    torch.position.set(0, 0.2, 0.15)
    head.add(torch)
    const lamp = new THREE.PointLight(0xffe7b0, 3, 7, 1.6)
    lamp.position.set(0, 0.2, 0.35)
    head.add(lamp)
  }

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
    return [sh, el, hand] as const
  }
  const leg = (side: 1 | -1) => {
    const hip = limb(0.45, 0.075, pants)
    hip.position.set(0.1 * side, -0.04, 0)
    hips.add(hip)
    const kn = limb(0.44, 0.065, pants)
    kn.position.y = -0.45
    hip.add(kn)
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.24), mat(0xe8e4da))
    foot.position.set(0, -0.47, 0.05)
    kn.add(foot)
    return [hip, kn] as const
  }
  const [shL, elL, handL] = arm(1)
  const [shR, elR, handR] = arm(-1)
  const [hipL, knL] = leg(1)
  const [hipR, knR] = leg(-1)
  root.traverse(o => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true })
  return { root, hips, torso, head, shL, elL, handL, shR, elR, handR, hipL, knL, hipR, knR }
}

function resetPose(r: Rig) {
  for (const g of [r.hips, r.torso, r.head, r.shL, r.elL, r.shR, r.elR, r.hipL, r.knL, r.hipR, r.knR]) g.rotation.set(0, 0, 0)
  r.hips.position.y = 0.95
}

function place(r: Rig, x: number, y: number, z: number, yaw: number) {
  r.root.position.set(x, y, z)
  r.root.rotation.set(0, yaw, 0)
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

function standPose(r: Rig, t: number, seed: number, talk = 0) {
  r.shL.rotation.z = 0.08
  r.shR.rotation.z = -0.08
  r.elL.rotation.x = -0.15
  r.elR.rotation.x = -0.15
  r.torso.rotation.z = Math.sin(t * 1.3 + seed) * 0.03
  r.head.rotation.y = Math.sin(t * 0.6 + seed) * 0.35
  if (talk) {
    r.shR.rotation.x = (-0.7 + Math.sin(t * 3 + seed) * 0.25) * talk
    r.elR.rotation.x = -1.2 * talk
  }
}

function climbPose(r: Rig, phase: number) {
  const s = Math.sin(phase)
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
  r.head.rotation.x = -0.35
}

function slipPose(r: Rig, fall: number, hang: number, t: number) {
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

function belayPose(r: Rig, lean: number, t: number) {
  r.hips.position.y = 0.9
  r.torso.rotation.x = -0.18 * lean
  r.hipL.rotation.x = -0.35
  r.knL.rotation.x = 0.45
  r.hipR.rotation.x = 0.25 * lean
  r.knR.rotation.x = 0.15
  r.shL.rotation.x = -1.0 - 0.2 * lean
  r.shR.rotation.x = -0.6 + Math.sin(t * 2.5) * 0.12 // feeding rope
  r.elL.rotation.x = -0.5
  r.elR.rotation.x = -0.9
  r.head.rotation.x = -0.6 // watching her climber
}

function sitPose(r: Rig, t: number, seed: number) {
  r.hips.position.y = 0.36
  r.hipL.rotation.x = -1.4
  r.hipR.rotation.x = -1.4
  r.knL.rotation.x = 1.5
  r.knR.rotation.x = 1.5
  r.shL.rotation.x = -0.6
  r.shR.rotation.x = -0.6 + Math.sin(t * 2 + seed) * 0.2
  r.elL.rotation.x = -0.9
  r.elR.rotation.x = -0.9
  r.torso.rotation.x = 0.15
  r.head.rotation.y = Math.sin(t * 0.5 + seed) * 0.4
}

function sitBlend(r: Rig, a: number, t: number, seed: number) {
  sitPose(r, t, seed)
  for (const g of [r.hipL, r.hipR, r.knL, r.knR, r.torso, r.shL, r.shR, r.elL, r.elR]) g.rotation.x *= a
  r.hips.position.y = lerp(0.95, 0.36, a)
  r.head.rotation.y *= a
}

function kneelReach(r: Rig, reach: number) {
  r.hips.position.y = lerp(0.95, 0.55, reach)
  r.hipL.rotation.x = -1.5 * reach
  r.knL.rotation.x = 1.5 * reach
  r.hipR.rotation.x = 0.1 * reach
  r.knR.rotation.x = 1.6 * reach
  r.torso.rotation.x = 0.85 * reach
  r.shR.rotation.x = -0.9 * reach
  r.shL.rotation.x = -0.4 * reach
  r.shL.rotation.z = 0.3 * reach
  r.elR.rotation.x = -0.1
  r.head.rotation.x = 0.3 * reach
}

function reachUp(r: Rig, phase: number) {
  climbPose(r, phase)
  r.shR.rotation.x = -2.95
  r.elR.rotation.x = 0
  r.head.rotation.x = -0.6
}

function haulPose(r: Rig, t: number, seed: number) {
  const s = Math.sin(t * 3 + seed)
  r.hips.position.y = 0.88
  r.torso.rotation.x = -0.3
  r.hipL.rotation.x = -0.45
  r.knL.rotation.x = 0.55
  r.hipR.rotation.x = 0.3
  r.knR.rotation.x = 0.2
  r.shL.rotation.x = -1.25 + s * 0.3
  r.shR.rotation.x = -1.25 - s * 0.3
  r.elL.rotation.x = -0.5 - Math.max(0, s) * 0.5
  r.elR.rotation.x = -0.5 - Math.max(0, -s) * 0.5
}

// ── World ────────────────────────────────────────────────────
function noise(x: number, y: number) {
  return Math.sin(x * 1.7 + y * 0.9) * 0.5 + Math.sin(x * 0.6 - y * 2.3) * 0.3 + Math.sin(x * 3.1 + y * 1.3) * 0.2
}

function buildMountain() {
  const g = new THREE.Group()
  const s = new THREE.Shape()
  s.moveTo(0, -0.5)
  for (let y = 0; y <= H; y += 1.1) s.lineTo(0.12 * noise(y, 0.3) + 0.05, y)
  s.lineTo(0.4, H + 0.15)
  s.lineTo(4.5, H + 0.35)
  s.lineTo(7.5, H - 1.2)
  s.lineTo(11, H - 6)
  s.lineTo(17, H - 14)
  s.lineTo(24, -0.5)
  s.lineTo(0, -0.5)
  const body = new THREE.ExtrudeGeometry(s, { depth: 10, bevelEnabled: false, steps: 24 })
  body.translate(0, 0, -5)
  const pos = body.attributes.position as THREE.BufferAttribute
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i)
    if (Math.abs(z) > 1.2 && x > 0.3) pos.setX(i, x + noise(y * 0.4, z) * 0.6)
    else if (x < 0.3 && y > 0.2 && y < H) {
      const onLine = Math.abs(z) < 0.8 || Math.abs(z - A_Z) < 0.5
      pos.setX(i, x + noise(y * 1.3, z * 1.7) * (onLine ? 0.05 : 0.22))
    }
  }
  body.computeVertexNormals()
  const rock = new THREE.Mesh(body, mat(COLORS.rock, { roughness: 0.95 }))
  rock.receiveShadow = true
  g.add(rock)

  const boulderGeo = new THREE.DodecahedronGeometry(1, 0)
  const bm = mat(COLORS.rockDark, { roughness: 1 })
  const rnd = (i: number) => (Math.sin(i * 127.1) * 43758.5453) % 1
  for (let i = 0; i < 46; i++) {
    const onFace = i < 26
    const y = onFace ? Math.abs(rnd(i)) * H : 0
    const z = onFace ? (rnd(i + 7) * 2 - 1) * 4.5 : (rnd(i + 3) * 2 - 1) * 4
    if (onFace && z > -1.6 && z < 3.6) continue // keep the routes and the camp clear
    const b = new THREE.Mesh(boulderGeo, bm)
    const sc = onFace ? 0.25 + Math.abs(rnd(i + 2)) * 0.45 : 0.3 + Math.abs(rnd(i + 5)) * 0.8
    b.scale.set(sc, sc * 0.8, sc)
    b.position.set(onFace ? -0.05 : -1 - Math.abs(rnd(i + 9)) * 9, y + (onFace ? 0 : sc * 0.4), z)
    b.rotation.set(rnd(i) * 3, rnd(i + 1) * 3, 0)
    b.castShadow = true
    g.add(b)
  }

  // Small milestone ledges with a glowing lip.
  const glow = mat(COLORS.accent, { emissive: COLORS.accent, emissiveIntensity: 1.4 })
  for (const [y, z] of [[Y1, 1.05], [Y3, -2.1]] as const) {
    const ledge = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.14, 1.2), mat(COLORS.rockDark))
    ledge.position.set(-0.12, y - 0.2, z)
    ledge.castShadow = true
    g.add(ledge)
    const lip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.03, 1.1), glow)
    lip.position.set(-0.33, y - 0.13, z)
    g.add(lip)
    const pl = new THREE.PointLight(COLORS.accent, 1.6, 3.5, 2)
    pl.position.set(-0.6, y, z + 0.2)
    g.add(pl)
  }

  // The camp ledge: a broad shelf where the team gathers.
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.32, 2.9), mat(COLORS.rockDark))
  shelf.position.set(-0.82, Y2 - 0.16, CAMP_Z + 0.25)
  shelf.castShadow = true
  shelf.receiveShadow = true
  g.add(shelf)
  const camLip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.03, 2.8), glow)
  camLip.position.set(-1.72, Y2 - 0.02, CAMP_Z + 0.25)
  g.add(camLip)
  // banner between two poles, with a string of warm lights
  const poleM = mat(0xd9d4c7)
  for (const z of [0.9, 3.4]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.6, 6), poleM)
    pole.position.set(-0.2, Y2 + 0.8, z)
    g.add(pole)
  }
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.32), mat(COLORS.accent, { side: THREE.DoubleSide, emissive: COLORS.accent, emissiveIntensity: 0.5 }))
  banner.position.set(-0.19, Y2 + 1.3, 2.15)
  banner.rotation.y = Math.PI / 2
  g.add(banner)
  const bulbM = mat(0xffd98a, { emissive: 0xffc457, emissiveIntensity: 2.5 })
  for (let i = 0; i <= 10; i++) {
    const t = i / 10
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 4), bulbM)
    b.position.set(-0.2, Y2 + 1.58 - Math.sin(t * Math.PI) * 0.12, lerp(0.9, 3.4, t))
    g.add(b)
  }
  const warm = new THREE.PointLight(0xffc477, 3, 5, 1.6)
  warm.position.set(-1.1, Y2 + 1.4, CAMP_Z + 0.3)
  g.add(warm)

  // The quiet ledge, off the route and out of the light.
  const nook = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.22, 1.3), mat(0x343935))
  nook.position.set(-0.5, SH.y - 0.11, SH.z)
  nook.castShadow = true
  nook.receiveShadow = true
  g.add(nook)

  // Holds on both routes.
  const holdM = mat(0x8a8f86, { roughness: 0.9 })
  const holdGeo = new THREE.DodecahedronGeometry(0.09, 0)
  const hold = (y: number, z: number, i: number) => {
    const h = new THREE.Mesh(holdGeo, holdM)
    h.position.set(-0.04, y, z + Math.sin(i * 2.3) * 0.08)
    h.scale.set(0.8, 0.6 + Math.abs(Math.sin(i)) * 0.5, 1.1)
    h.rotation.set(i, i * 0.7, 0)
    h.castShadow = true
    g.add(h)
  }
  for (let y = 0.5, i = 0; y < H - 0.4; y += 0.42, i++) hold(y, i % 2 ? 0.26 : -0.26, i)
  for (let y = Y2 + 0.3, i = 0; y < H - 0.4; y += 0.45, i++) hold(y, A_Z + (i % 2 ? 0.24 : -0.24), i + 50)
  return g
}

function buildPulley() {
  const g = new THREE.Group()
  const wood = mat(0x8a6a48)
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.0, 0.1), wood)
  post.position.set(0.75, H + 1.15, CAMP_Z)
  g.add(post)
  const beam = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.1, 0.1), wood)
  beam.position.set(-0.15, H + 2.1, CAMP_Z)
  g.add(beam)
  const brace = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.0, 0.08), wood)
  brace.position.set(0.45, H + 1.7, CAMP_Z)
  brace.rotation.z = -0.6
  g.add(brace)
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.035, 6, 14), mat(COLORS.accent, { emissive: COLORS.accent, emissiveIntensity: 0.9 }))
  wheel.position.set(LIFT_X, H + 1.95, CAMP_Z)
  g.add(wheel)
  g.traverse(o => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true })
  return { g, wheel }
}

function buildSky(scene: THREE.Scene) {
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
  const moon = new THREE.Mesh(new THREE.SphereGeometry(2.2, 20, 16), new THREE.MeshBasicMaterial({ color: 0xf4efe0 }))
  moon.position.set(-22, 30, -55)
  scene.add(moon)
  const far = mat(0x111a16, { roughness: 1 })
  const far2 = mat(0x0d1411, { roughness: 1 })
  for (let i = 0; i < 14; i++) {
    const h = 8 + ((i * 37) % 11) * 1.6
    const c = new THREE.Mesh(new THREE.ConeGeometry(6 + (i % 4) * 2, h, 5), i % 2 ? far : far2)
    c.position.set(-40 + i * 7.5, h / 2 - 1, -30 - (i % 3) * 8)
    c.rotation.y = i
    scene.add(c)
  }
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

  const hemi = new THREE.HemisphereLight(0xa9c2d6, 0x18241c, 1.25)
  scene.add(hemi)
  const fillLight = new THREE.DirectionalLight(0x9ab0ff, 0.7)
  fillLight.position.set(-10, 6, 14)
  scene.add(fillLight)
  const moonLight = new THREE.DirectionalLight(0xd2deff, 2.4)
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
  const stoneM = mat(0x56605a)
  for (let i = 0; i < 16; i++) {
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.05, 6), stoneM)
    st.position.set(-13 + i * 0.8, 0.02, (i % 2 ? 0.18 : -0.18))
    st.receiveShadow = true
    scene.add(st)
  }
  // base camp: two tents and a fire with people around it
  const tentM = mat(0xb4552f, { emissive: 0x3a1206, emissiveIntensity: 0.4 })
  for (const [x, z, s] of [[-13.6, -2.2, 1], [-11.2, -2.6, 0.85]] as const) {
    const tent = new THREE.Mesh(new THREE.ConeGeometry(0.9 * s, 1.1 * s, 4), tentM)
    tent.position.set(x, 0.55 * s, z)
    tent.rotation.y = Math.PI / 4
    tent.castShadow = true
    scene.add(tent)
  }
  const FIRE = new THREE.Vector3(-12.4, 0, -1.0)
  const fire = new THREE.PointLight(0xff8a3c, 4, 7, 1.8)
  fire.position.set(FIRE.x, 0.4, FIRE.z)
  scene.add(fire)
  const ember = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), mat(0xff7a2c, { emissive: 0xff5a10, emissiveIntensity: 2 }))
  ember.position.set(FIRE.x, 0.15, FIRE.z)
  scene.add(ember)

  // Belay anchor
  const ANCHOR = new THREE.Vector3(-0.08, Y1 + 0.7, 0)
  const bolt = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.018, 6, 10), mat(0xd9d4c7, { metalness: 0.6, roughness: 0.4 }))
  bolt.position.copy(ANCHOR)
  bolt.rotation.y = Math.PI / 2
  scene.add(bolt)

  // ── Cast ──
  const SKIN = { a: 0x8d5a3b, b: 0x7a4a2e, c: 0x9a6040, d: 0x6e4128, e: 0xb27a52 }
  const me = buildRig({ jacket: 0x2f9e6a, pants: 0x1d2430, skin: SKIN.a, hair: 0x16110d, beard: true, lamp: true, pack: true, stripe: true })
  const belayer = buildRig({ jacket: 0x3b6fd1, pants: 0x2b2f3a, skin: SKIN.b, hair: 0x120d0a, helmet: 0xe8e4da, bun: true })
  const mate = buildRig({ jacket: 0xe07a2f, pants: 0x2b2f3a, skin: SKIN.e, hair: 0x1a120c, pack: true })
  const student = buildRig({ jacket: 0xe5b53a, pants: 0x30343f, skin: SKIN.c, hair: 0x120d0a, bun: true })
  const org1 = buildRig({ jacket: 0x8a5cc7, pants: 0x22262f, skin: SKIN.d, hair: 0x120d0a, beard: true })
  const org2 = buildRig({ jacket: 0xc84a4a, pants: 0x22262f, skin: SKIN.c, hair: 0x1a120c, bun: true })
  const camp1 = buildRig({ jacket: 0x3aa6a0, pants: 0x22262f, skin: SKIN.d, hair: 0x120d0a })
  const camp2 = buildRig({ jacket: 0xd06a93, pants: 0x22262f, skin: SKIN.e, hair: 0x120d0a, bun: true })
  const cast = [me, belayer, mate, student, org1, org2, camp1, camp2]
  cast.forEach(r => scene.add(r.root))

  // ── Ropes: thin cylinders stretched between points ──
  const ropeM = mat(0xe9d9a6, { roughness: 0.6 })
  const ropeGeo = new THREE.CylinderGeometry(0.016, 0.016, 1, 5)
  const ropes: THREE.Mesh[] = []
  const rope = () => { const m = new THREE.Mesh(ropeGeo, ropeM); m.castShadow = true; scene.add(m); ropes.push(m); return m }
  const UP = new THREE.Vector3(0, 1, 0)
  const tmp = new THREE.Vector3()
  const span = (m: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3, on = true) => {
    m.visible = on
    if (!on) return
    tmp.subVectors(b, a)
    const len = tmp.length()
    if (len < 1e-4) { m.visible = false; return }
    m.position.copy(a).addScaledVector(tmp, 0.5)
    m.scale.set(1, len, 1)
    m.quaternion.setFromUnitVectors(UP, tmp.divideScalar(len))
  }
  const belayUp = rope(), belayDown = rope()
  const teamRope = rope()
  const liftMain = rope(), liftA = rope(), liftB = rope(), haul1 = rope(), haul2 = rope(), haulTail = rope()

  const pulley = buildPulley()
  scene.add(pulley.g)
  const platform = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.07, 1.1), mat(0x8a6a48))
  platform.castShadow = true
  platform.receiveShadow = true
  scene.add(platform)

  // a laptop for the quiet hours
  const laptop = new THREE.Group()
  const lapBase = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.02, 0.21), mat(0x2a2d30))
  lapBase.position.set(0, 0.47, 0.3)
  laptop.add(lapBase)
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.2), new THREE.MeshBasicMaterial({ color: 0xbfe3ff, side: THREE.DoubleSide }))
  screen.position.set(0, 0.57, 0.4)
  screen.rotation.x = 0.35
  laptop.add(screen)
  const glowL = new THREE.PointLight(0x9fd0ff, 1.4, 2.5, 1.8)
  glowL.position.set(0, 0.62, 0.3)
  laptop.add(glowL)
  laptop.visible = false
  me.root.add(laptop)

  let target = 0
  let shown = 0
  let raf = 0
  let visible = true
  const t0 = performance.now()
  const camPos = new THREE.Vector3()
  const camLook = new THREE.Vector3()
  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), v4 = new THREE.Vector3()

  const pose = (p: number, t: number) => {
    cast.forEach(resetPose)

    // ── Dhanush ──
    let x = HANG_X, y = 0, z = 0, yaw = Math.PI / 2
    const fireYaw = yawTo(FIRE.x + 11.7, FIRE.z + 0.1)
    laptop.visible = false
    if (p < SEG.talk[1]) {
      x = -11.7; z = -0.1; yaw = fireYaw
      standPose(me, t, 0, 1)
    } else if (p < SEG.walk[1]) {
      const k = local(p, SEG.walk)
      x = lerp(-11.7, HANG_X - 0.05, ease(k))
      z = lerp(-0.1, 0, k)
      walkPose(me, x * 3.2, k < 0.98 ? 1 : 0)
      if (k < 0.08) yaw = lerp(fireYaw, Math.PI / 2, k / 0.08)
    } else if (p < SEG.climb1[1]) {
      y = lerp(0, Y1, ease(local(p, SEG.climb1)))
      climbPose(me, y * 2.4)
    } else if (p < SEG.slip[1]) {
      const k = local(p, SEG.slip)
      const fall = clamp(k / 0.35)
      y = lerp(Y1, YS, ease(fall))
      const hang = clamp((k - 0.35) / 0.65)
      slipPose(me, fall < 1 ? 1 - hang : 0, ease(hang), t)
      x = HANG_X - 0.12 * (1 - hang) - Math.sin(fall * Math.PI) * 0.25
    } else if (p < SEG.shadow[1]) {
      const k = local(p, SEG.shadow)
      const w = ease(clamp(k / 0.15))
      const sIn = ease(clamp((k - 0.15) / 0.08)), sOut = ease(clamp((k - 0.9) / 0.1))
      x = lerp(HANG_X, SH.x, w); y = lerp(YS, SH.y, w); z = lerp(0, SH.z, w)
      if (w < 1) climbPose(me, k * 30)
      else {
        yaw = sOut > 0 ? lerp(-Math.PI / 2, Math.PI / 2, sOut) : lerp(Math.PI / 2, -Math.PI / 2, sIn)
        const a = sIn * (1 - sOut)
        sitBlend(me, a, t, 0)
        me.shL.rotation.x = (-0.95 + Math.sin(t * 9) * 0.05) * a
        me.shR.rotation.x = (-0.95 + Math.sin(t * 9 + 1.3) * 0.05) * a
        me.elL.rotation.x = -0.75 * a
        me.elR.rotation.x = -0.75 * a
        me.head.rotation.set(0.4 * a, 0, 0)
        laptop.visible = a > 0.6
      }
    } else if (p < SEG.climb2[1]) {
      const k = local(p, SEG.climb2)
      if (k < 0.12) {
        const w = ease(k / 0.12)
        x = lerp(SH.x, HANG_X, w); z = lerp(SH.z, 0, w); y = SH.y
        climbPose(me, k * 30)
      } else {
        y = lerp(SH.y, Y2, ease((k - 0.12) / 0.88))
        climbPose(me, y * 2.4)
      }
    } else if (p < SEG.pull[1]) {
      const k = local(p, SEG.pull)
      const a = ease(clamp(k / 0.3))
      y = Y2
      x = lerp(HANG_X, -0.72, a)
      z = lerp(0, 0.9, a)
      if (k < 0.3) climbPose(me, k * 20)
      else {
        yaw = Math.PI // facing back along the wall, toward the student
        kneelReach(me, ease(clamp((k - 0.3) / 0.25)) * (1 - ease(clamp((k - 0.85) / 0.15)) * 0.6))
      }
    } else if (p < SEG.camp[1]) {
      const k = local(p, SEG.camp)
      const w = ease(clamp(k / 0.35))
      y = Y2
      x = lerp(-0.72, -0.85, w)
      z = lerp(0.9, 1.45, w)
      yaw = lerp(Math.PI, 2.2, w)
      if (w < 1) walkPose(me, z * 14, 0.6)
      else standPose(me, t, 0, 1)
    } else if (p < SEG.climb4[1]) {
      const inC3 = p < SEG.climb3[1]
      const k = local(p, inC3 ? SEG.climb3 : SEG.climb4)
      if (inC3 && k < 0.14) {
        const w = ease(k / 0.14)
        y = Y2
        x = lerp(-0.85, HANG_X, w)
        z = lerp(1.45, 0, w)
        yaw = lerp(2.2, Math.PI / 2, w)
        walkPose(me, z * 14, 0.6)
      } else {
        const kk = inC3 ? (k - 0.14) / 0.86 : k
        y = inC3 ? lerp(Y2, Y3, ease(kk)) : lerp(Y3, Y4, ease(kk))
        climbPose(me, y * 2.4)
      }
    } else if (p < SEG.mantle[1]) {
      const k = ease(local(p, SEG.mantle))
      y = lerp(Y4, H + 0.15, k)
      x = lerp(HANG_X, 0.55, clamp((k - 0.5) / 0.5))
      climbPose(me, y * 2.4)
      const up = clamp((k - 0.45) / 0.55)
      me.hipL.rotation.x = lerp(me.hipL.rotation.x, -1.6, up)
      me.knL.rotation.x = lerp(me.knL.rotation.x, 1.9, up)
      me.torso.rotation.x = lerp(0.12, 0.5, Math.sin(up * Math.PI))
    } else if (p < SEG.hoist[1]) {
      const k = local(p, SEG.hoist)
      const w = ease(clamp(k / 0.22))
      x = lerp(0.55, 1.75, w)
      z = lerp(0, CAMP_Z, w)
      y = topY(x)
      if (w < 1) { yaw = yawTo(1.2, CAMP_Z); walkPose(me, (x + z) * 4, 1) }
      else { yaw = -Math.PI / 2; haulPose(me, t, 0) }
    } else {
      const k = local(p, SEG.end)
      x = 1.75; z = CAMP_Z; y = topY(x)
      const turn = ease(clamp(k / 0.3))
      yaw = lerp(Math.PI * 1.5, PEAK_YAW, turn)
      if (turn < 1) haulPose(me, t, 0)
      else sitBlend(me, ease(clamp((k - 0.35) / 0.35)), t, 0)
    }
    me.torso.rotation.x += Math.sin(t * 2) * 0.015
    place(me, x, y, z, yaw)
    const meX = x, meY = y, meZ = z

    // ── Belayer: walks out with him, then holds his rope from the ground ──
    {
      const BX = -1.9, BZ = 0.7
      if (p < SEG.talk[1]) {
        place(belayer, -12.9, 0, 0.1, yawTo(FIRE.x + 12.9, FIRE.z - 0.1))
        standPose(belayer, t, 1, 0.4)
      } else if (p < SEG.walk[1]) {
        const k = local(p, SEG.walk)
        const bx = Math.min(lerp(-12.9, BX, ease(clamp((k - 0.06) / 0.94))), BX)
        const bz = lerp(0.1, BZ, ease(k))
        place(belayer, bx, 0, bz, Math.PI / 2)
        if (bx < BX - 0.02) walkPose(belayer, bx * 3.2, 1)
        else belayPose(belayer, 1, t)
      } else if (p < SEG.slip[1] + 0.005) {
        const slipK = local(p, SEG.slip)
        const lean = 1 + Math.sin(clamp(slipK / 0.6) * Math.PI) * 0.9
        place(belayer, BX, 0, BZ, yawTo(-HANG_X - 0.3 - BX, -BZ))
        belayPose(belayer, p < SEG.slip[0] ? 1 : lean, t)
      } else if (p < SEG.shadow[1]) {
        // the quiet part has no audience: she heads back to camp
        const w = ease(local(p, [SEG.slip[1] + 0.005, SEG.shadow[1]]))
        const bx = lerp(BX, -12.0, w)
        place(belayer, bx, 0, lerp(BZ, 0.4, w), w < 1 ? -Math.PI / 2 : yawTo(FIRE.x + 12, FIRE.z - 0.4))
        if (w < 1) walkPose(belayer, bx * 3.2, 1)
        else sitPose(belayer, t, 1)
      } else {
        place(belayer, -12.0, 0, 0.4, yawTo(FIRE.x + 12, FIRE.z - 0.4))
        sitPose(belayer, t, 1)
      }
    }

    // ── The student: climbs below him, is pulled up onto the camp ledge ──
    {
      let sx = -2.7, sy = 0, sz = 1.3, sYaw = Math.PI / 2
      if (p < 0.44) {
        sx = -12.2; sz = -1.85; sYaw = yawTo(FIRE.x + 12.2, FIRE.z + 1.85)
        sitPose(student, t, 2)
      } else if (p < 0.47) {
        const w = ease(local(p, [0.44, 0.47]))
        sx = lerp(-7, HANG_X, w); sz = lerp(0.8, 0, w)
        walkPose(student, sx * 3.2, 1)
      } else if (p < SEG.climb2[1]) {
        sx = HANG_X; sz = 0
        sy = lerp(0, Y2 - 2.1, ease(local(p, [0.47, SEG.climb2[1]])))
        climbPose(student, sy * 2.4 + 1)
      } else if (p < SEG.pull[1]) {
        const k = local(p, SEG.pull)
        sx = HANG_X; sz = 0
        if (k < 0.75) {
          sy = lerp(Y2 - 2.1, Y2 - 1.2, ease(clamp((k - 0.3) / 0.45)))
          if (k > 0.3) reachUp(student, sy * 2.4)
          else climbPose(student, sy * 2.4 + k * 8)
        } else {
          const w = ease((k - 0.75) / 0.25)
          sy = lerp(Y2 - 1.2, Y2, w)
          sx = lerp(HANG_X, -0.6, w)
          sz = lerp(0, 0.75, w)
          sYaw = lerp(Math.PI / 2, -0.6, w)
          reachUp(student, sy * 2.4)
          student.hipL.rotation.x = lerp(student.hipL.rotation.x, -1.5, w)
        }
      } else if (p < 0.63) {
        sx = -0.55; sy = Y2; sz = 2.05; sYaw = yawTo(-0.3, -0.6)
        if (p < SEG.camp[0] + 0.012) walkPose(student, p * 900, 0.6)
        else standPose(student, t, 2, 0.6)
      } else if (p < SEG.hoist[0]) {
        const w = ease(local(p, [0.63, 0.65]))
        sx = lerp(-0.55, LIFT_X, w); sy = Y2 + 0.07 * w; sz = lerp(2.05, CAMP_Z - 0.28, w); sYaw = -0.4
        if (w < 1) walkPose(student, sz * 14, 0.6)
        else standPose(student, t, 2)
      } else {
        sy = -1 // set below, with the lift
      }
      place(student, sx, sy, sz, sYaw)
    }

    // ── Organisers at the camp; they ride the lift up at the end ──
    const liftY = lerp(Y2 + 0.07, topY(0) + 0.02, ease(local(p, [SEG.hoist[0] + 0.015, SEG.hoist[1] - 0.005])))
    if (p < 0.63) {
      place(org1, -0.95, Y2, 1.3, yawTo(0.6, 0.5))
      standPose(org1, t, 3, 1)
    } else if (p < SEG.hoist[0]) {
      const w = ease(local(p, [0.63, 0.65]))
      place(org1, lerp(-0.95, LIFT_X, w), Y2 + 0.07 * w, lerp(1.3, CAMP_Z + 0.28, w), -0.4)
      if (w < 1) walkPose(org1, w * 12, 0.6)
      else standPose(org1, t, 3)
    }
    place(org2, -1.15, Y2, 3.05, yawTo(0.5, -0.8))
    standPose(org2, t, 4, p > SEG.camp[0] && p < SEG.camp[1] ? 1 : 0.3)

    // On the lift, then stepping off onto the summit
    const offK = local(p, [SEG.end[0], SEG.end[0] + 0.018])
    for (const [r, dz, fx, fz, seed] of [[student, -0.28, 1.05, CAMP_Z - 0.75, 2], [org1, 0.28, 1.1, CAMP_Z + 0.8, 3]] as const) {
      if (p < SEG.hoist[0]) continue
      if (p < SEG.end[0]) {
        place(r, LIFT_X, liftY, CAMP_Z + dz, -0.4)
        standPose(r, t, seed)
        r.head.rotation.x = -0.4
        r.shL.rotation.x = -2.2 // holding the line
        r.elL.rotation.x = -0.4
      } else {
        const w = ease(offK)
        const px = lerp(LIFT_X, fx, w)
        place(r, px, topY(px), lerp(CAMP_Z + dz, fz, w), w < 1 ? Math.PI / 2 : PEAK_YAW)
        if (w < 1) walkPose(r, px * 4, 1)
        else sitBlend(r, ease(clamp((local(p, SEG.end) - 0.4) / 0.35)), t, seed)
      }
    }

    // ── Teammate: from the camp, climbs beside him to the top, then hauls ──
    {
      let mx = -0.85, my = Y2, mz = 2.6, mYaw = yawTo(0.3, -0.6)
      if (p < SEG.climb3[0]) {
        standPose(mate, t, 5, p > 0.58 ? 0.5 : 0)
      } else if (p < SEG.mantle[1]) {
        const k = local(p, [SEG.climb3[0], SEG.mantle[1]])
        if (k < 0.08) {
          const w = ease(k / 0.08)
          mx = lerp(-0.85, HANG_X, w); mz = lerp(2.6, A_Z, w); my = Y2
          mYaw = lerp(mYaw, Math.PI / 2, w)
          walkPose(mate, mz * 10, 0.7)
        } else {
          mx = HANG_X; mz = A_Z; mYaw = Math.PI / 2
          my = Math.min(Y4, Math.max(Y2, meY - 0.9))
          climbPose(mate, my * 2.4 + 2)
        }
      } else if (p < SEG.end[0]) {
        const k = local(p, SEG.hoist)
        const up = ease(clamp(k / 0.15))
        const w = ease(clamp((k - 0.15) / 0.2))
        if (up < 1) {
          mx = lerp(HANG_X, 0.55, up); mz = A_Z; my = lerp(Y4, topY(0.55), up)
          mYaw = Math.PI / 2
          climbPose(mate, my * 2.4)
          mate.hipL.rotation.x = lerp(mate.hipL.rotation.x, -1.6, up)
        } else if (w < 1) {
          mx = lerp(0.55, 2.45, w); mz = lerp(A_Z, CAMP_Z, w); my = topY(mx)
          mYaw = yawTo(1.9, CAMP_Z - A_Z)
          walkPose(mate, (mx - mz) * 4, 1)
        } else {
          mx = 2.45; mz = CAMP_Z; my = topY(mx); mYaw = -Math.PI / 2
          haulPose(mate, t, 1.3)
        }
      } else {
        const k = local(p, SEG.end)
        mx = 2.45; mz = CAMP_Z + 0.1; my = topY(mx)
        const turn = ease(clamp(k / 0.3))
        mYaw = lerp(Math.PI * 1.5, PEAK_YAW, turn)
        if (turn < 1) haulPose(mate, t, 1.3)
        else sitBlend(mate, ease(clamp((k - 0.38) / 0.35)), t, 5)
      }
      place(mate, mx, my, mz, mYaw)
    }

    // ── Base camp: two around the fire ──
    place(camp1, FIRE.x - 0.75, 0, FIRE.z + 0.35, yawTo(0.75, -0.35))
    sitPose(camp1, t, 6)
    place(camp2, FIRE.x + 0.55, 0, FIRE.z - 0.55, yawTo(-0.55, 0.55))
    sitPose(camp2, t, 7)
    if (p < 0.05) { // waving him off
      camp2.shR.rotation.x = -2.6 + Math.sin(t * 6) * 0.3
      camp2.elR.rotation.x = -0.3
    }

    cast.forEach(r => r.root.updateMatrixWorld(true))

    // ── Ropes ──
    const onBelay = p > SEG.climb1[0] && p < SEG.slip[1] + 0.005
    me.hips.getWorldPosition(v1)
    belayer.handL.getWorldPosition(v2)
    span(belayUp, ANCHOR, v1, onBelay)
    const tying = p > SEG.walk[1] - 0.015 && p <= SEG.climb1[0]
    span(belayDown, v2, ANCHOR, onBelay || tying)
    if (tying) span(belayDown, v2, v1)
    const roped = p > SEG.climb3[0] + 0.012 && p < SEG.hoist[0] + 0.03
    mate.hips.getWorldPosition(v3)
    span(teamRope, v1, v3, roped)

    platform.position.set(LIFT_X, (p < SEG.hoist[0] ? Y2 + 0.035 : liftY - 0.035), CAMP_Z)
    const rig = ease(local(p, [SEG.mantle[1] - 0.005, SEG.hoist[0] + 0.012]))
    pulley.g.visible = rig > 0.01
    pulley.g.scale.setScalar(Math.max(0.01, rig))
    pulley.g.position.set((1 - rig) * 0.75, (1 - rig) * (H + 1.1), (1 - rig) * CAMP_Z)
    pulley.wheel.rotation.z = -liftY * 3
    const lifting = rig >= 1
    v4.set(LIFT_X, liftY + 1.6, CAMP_Z)
    span(liftMain, tmp.set(LIFT_X, H + 1.8, CAMP_Z).clone(), v4, lifting)
    span(liftA, v4, v2.set(LIFT_X, liftY + 0.02, CAMP_Z - 0.5), lifting)
    span(liftB, v4, v2.set(LIFT_X, liftY + 0.02, CAMP_Z + 0.5), lifting)
    const hauling = lifting && p < SEG.end[0] + 0.02
    me.handR.getWorldPosition(v1)
    mate.handR.getWorldPosition(v3)
    span(haul1, v2.set(LIFT_X + 0.12, H + 2.0, CAMP_Z), v1, hauling)
    span(haul2, v1, v3, hauling)
    span(haulTail, v3, v4.set(v3.x + 0.9, topY(v3.x + 0.9) + 0.03, CAMP_Z + 0.3), hauling)

    // The quiet hours: the world dims around one lamp and one screen.
    const dark = Math.sin(local(p, [SEG.shadow[0] - 0.01, SEG.shadow[1] + 0.01]) * Math.PI)
    hemi.intensity = 1.25 * (1 - 0.7 * dark)
    moonLight.intensity = 2.4 * (1 - 0.65 * dark)
    fillLight.intensity = 0.7 * (1 - 0.8 * dark)

    // ── Camera ──
    const climbing = clamp((p - 0.1) / 0.08)
    const top = ease(clamp((p - 0.87) / 0.08))
    const atCamp = Math.sin(local(p, [SEG.climb2[0] + 0.03, SEG.climb3[0] + 0.03]) * Math.PI)
    const hoistW = ease(clamp((p - SEG.hoist[0] - 0.01) / 0.025)) * (1 - ease(clamp((p - SEG.hoist[1] + 0.01) / 0.03)))
    const narrow = camera.aspect < 0.8 ? 1 : 0
    const fx = lerp(meX, 1.6, top), fy = meY + 1.1, fz = lerp(meZ, CAMP_Z * 0.5, top)
    let ox = lerp(lerp(-1.2, -4.2, climbing), -6, top) - atCamp * 1.8
    let oy = lerp(lerp(1.1, 0.2, climbing), 1.4, top) + atCamp * 2.4
    let oz = lerp(lerp(7.5, 6.2, climbing), 11, top) + atCamp * 2.5 + narrow * 3
    let lx = fx + lerp(0.6, 1.2, climbing) + top * 0.4, ly = fy + lerp(0, 0.6, climbing) - top * 0.4, lz = fz + atCamp * 0.6
    const shW = ease(clamp((p - SEG.shadow[0] - 0.008) / 0.03)) * (1 - ease(clamp((p - SEG.shadow[1] + 0.015) / 0.03)))
    if (shW > 0) {
      ox = lerp(ox, -9.5, shW); oy = lerp(oy, 1.2, shW); oz = lerp(oz, 11 + narrow * 3, shW)
      lx = lerp(lx, SH.x - 0.6, shW); ly = lerp(ly, SH.y + 1.1, shW); lz = lerp(lz, SH.z + 0.4, shW)
    }
    const endW = ease(local(p, [SEG.end[0] + 0.01, 1]))
    lx += endW * 3; ly += endW * 1.4; lz -= endW * 3.5
    if (hoistW > 0) {
      const midY = (topY(1) + liftY) / 2 + 0.6
      ox = lerp(ox, -7.5, hoistW); oy = lerp(oy, 0.4, hoistW); oz = lerp(oz, 8 + (H - liftY) * 0.55 + narrow * 3, hoistW)
      lx = lerp(lx, 0.4, hoistW); ly = lerp(ly, midY, hoistW); lz = lerp(lz, CAMP_Z, hoistW)
    }
    camLook.set(lx, ly, lz)
    const free = Math.max(hoistW, shW)
    camPos.set(lerp(fx, lx, free) + ox, lerp(fy, ly, free) + oy, lerp(fz, lz, free) + oz)
    camera.position.copy(camPos)
    camera.lookAt(camLook)
    moonLight.target.position.set(meX, meY, 0)
    moonLight.position.set(meX - 14, meY + 30, 18)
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
    pose(shown, (now - t0) / 1000)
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

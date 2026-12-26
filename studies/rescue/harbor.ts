import * as THREE from 'three'
import { Fabrication, local, tau } from './harbor/fabrication'
import plating from './ship/plating.webp'
import relief from './ship/plating-n.webp'

const ceramic = 0xd4d0c4,
  zinc = 0x9ca5ab,
  steel = 0x606b76,
  carbon = 0x303942,
  joint = 0x171d24
const white = 0xd7e9fd,
  copper = 0xb95f2e,
  amber = 0xffb468
const signs = [-1, 1]

function surface() {
  const loader = new THREE.TextureLoader()
  function sheet(src: string) {
    const tex = loader.load(src)
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping
    tex.anisotropy = 4
    return tex
  }
  return new THREE.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0.47,
    roughness: 0.58,
    map: sheet(plating),
    normalMap: sheet(relief),
    normalScale: new THREE.Vector2(0.7, 0.7),
  })
}

// Flush light panels on a radial deck and the outward-facing cylindrical wall.
function deck(g: Fabrication, a: number, r: number, x: number, z: number, w: number, h: number, c: number) {
  g.face(
    local(a, r - h, z, x - w),
    local(a, r + h, z, x - w),
    local(a, r + h, z, x + w),
    local(a, r - h, z, x + w),
    c,
  )
}

function wall(g: Fabrication, a: number, r: number, x: number, z: number, w: number, h: number, c: number) {
  g.face(
    local(a, r, z - h, x - w),
    local(a, r, z - h, x + w),
    local(a, r, z + h, x + w),
    local(a, r, z + h, x - w),
    c,
  )
}

function registry(frame: Fabrication, lights: Fabrication, a: number) {
  frame.box(a, 9.16, 0, 0.714, 0.88, 0.92, 0.11, joint)
  frame.box(a, 9.918, 0, 0, 0.13, 0.9, 0.69, joint)
  const rows = ['11110', '10001', '10001', '11110', '10100', '10010', '10001']
  rows.forEach((row, i) => {
    for (let j = 0; j < row.length; j++) {
      if (row[j] === '0') continue
      deck(lights, a, 9.16 + (3 - i) * 0.095, (2 - j) * 0.095, 0.771, 0.029, 0.029, amber)
      wall(lights, a, 9.988, (j - 2) * 0.078, (3 - i) * 0.078, 0.024, 0.024, amber)
    }
  })
}

function pier(frame: Fabrication, lights: Fabrication, beacons: Fabrication, a: number) {
  // Deep, open-sided berths with two long grappling arms and a recessed approach ramp.
  frame.box(a, 8.79, 0, 0.59, 2.02, 1.68, 0.16, steel)
  frame.box(a, 8.73, 0, 0.68, 1.91, 1.34, 0.07, joint)
  frame.box(a, 9.49, 0, 0.87, 0.42, 1.59, 0.55, ceramic)
  frame.box(a, 9.52, -0.07, 1.2, 0.35, 1.07, 0.15, steel)
  frame.box(a, 9.52, -0.07, 1.3, 0.31, 0.92, 0.06, zinc)
  for (const sign of signs) {
    const x = sign * 0.72
    frame.box(a, 8.43, x, 0.85, 1.96, 0.145, 0.35, carbon)
    frame.box(a, 8.36, x, 1.03, 1.79, 0.13, 0.07, zinc)
    frame.box(a, 7.59, x, 1.04, 0.29, 0.21, 0.15, copper)
    frame.box(a, 8.96, x, 1.08, 0.19, 0.23, 0.17, steel)
    for (let n = 0; n < 8; n++) {
      deck(lights, a, 7.88 + n * 0.175, sign * 0.453, 0.717, 0.018, 0.035, n < 2 ? amber : white)
    }
    const tip = local(a, 7.57, 1.22, x)
    frame.beam(local(a, 7.57, 1.05, x), tip, 0.019, steel)
    beacons.box(a, 7.57, x, 1.22, 0.055, 0.055, 0.077, 0xff501f)
  }
  for (let n = 0; n < 11; n++) {
    wall(lights, a, 9.707, (n - 5) * 0.119, 0.981, 0.044, 0.023, n % 3 ? white : amber)
  }
}

function bridges(frame: Fabrication, lights: Fabrication) {
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12
    const width = i % 3 ? 0.163 : 0.315
    const jointAt = (t: number, side: number, z: number) =>
      local(a, 5.79 + t * 2.51, z, (width + t * 0.19) * side + t * 0.28)
    for (const sign of signs) {
      for (const h of [-0.168, 0.168]) {
        frame.beam(jointAt(0, sign, h), jointAt(1, sign, h), 0.052, zinc)
      }
      for (let k = 0; k < 7; k++) {
        const d = k % 2 ? 0.163 : -0.163
        frame.beam(jointAt(k / 7, sign, d), jointAt((k + 1) / 7, sign, -d), 0.029, steel)
      }
      frame.box(a, 6, sign * width, 0, 0.24, 0.14, 0.5, steel)
      frame.box(a, 7.99, sign * (width + 0.16) + 0.25, 0, 0.35, 0.19, 0.53, zinc)
      deck(lights, a, 7.97, sign * (width + 0.16) + 0.25, 0.27, 0.031, 0.062, white)
    }
    for (let k = 0; k < 5; k++) {
      const d = k % 2 ? -1 : 1
      frame.beam(jointAt(k / 5, d, 0.172), jointAt((k + 1) / 5, -d, 0.172), 0.029, ceramic)
    }
    if (i % 3 === 0) {
      frame.beam(jointAt(0, 0, 0), jointAt(1, 0, 0), 0.212, ceramic, 12)
      for (const sign of signs) {
        frame.beam(jointAt(0, sign, 0.24), jointAt(1, sign, 0.24), 0.032, copper, 6)
      }
      frame.box(a, 6.43, 0.077, 0, 0.22, 0.92, 0.55, steel)
    }
  }

  // Folded radiator banks occupy selected bays, leaving the other trusses open to the sky.
  for (const slot of [1, 4, 8, 10]) {
    const a = ((slot + 0.5) * tau) / 12
    for (const sign of signs) {
      frame.box(a, 7.36, sign * 0.513, -0.21, 1.46, 0.942, 0.055, steel)
      for (let k = 0; k < 7; k++) {
        deck(frame, a, 6.76 + k * 0.197, sign * 0.513, -0.18, 0.45, 0.085, 0x253448)
      }
    }
    frame.box(a, 7.46, 0, -0.14, 1.43, 0.062, 0.079, ceramic)
  }
}

function torus(frame: Fabrication, lights: Fabrication, beacons: Fabrication) {
  // The reinforced service spine is visible in the shadow of each armour module.
  frame.arc([
    [8.07, 0.371, carbon],
    [9.72, 0.371, joint],
    [9.72, -0.405, steel],
    [8.07, -0.405, joint],
  ])
  frame.arc([
    [7.97, 0.08, steel],
    [8.12, 0.08, steel],
    [8.12, -0.08, carbon],
    [7.97, -0.08, zinc],
  ])
  const angle = tau / 24
  for (let i = 0; i < 24; i++) {
    const a = i * angle
    const docking = i % 6 === 0,
      logo = i % 8 === 3
    const top = docking ? 0.48 : 0.62 + 0.036 * Math.sin(i * 5)
    const panel = i % 5 === 1 ? zinc : ceramic
    frame.arc(
      [
        [8.13, 0.31, steel],
        [8.34, top - 0.065, panel],
        [8.47, top, zinc],
        [9.56, top, panel],
        [9.906, 0.32, steel],
        [9.906, -0.24, panel],
        [9.63, -0.55, steel],
        [8.38, -0.55, carbon],
        [8.13, -0.28, joint],
      ],
      a - angle * 0.479,
      a + angle * 0.479,
    )
    frame.arc(
      [
        [9.887, 0.146, carbon],
        [9.977, 0.146, joint],
        [9.977, -0.14, carbon],
        [9.887, -0.14, carbon],
      ],
      a - 0.099,
      a + 0.099,
    )
    for (let k = 0; k < 19; k++) {
      if ((logo && Math.abs(k - 9) < 5) || (k + i * 7) % 5 === 3) continue
      const t = a + (k - 9) * 0.0102
      wall(lights, t, 9.981, 0, 0.035, 0.031, 0.03, k % 7 ? white : amber)
      if (i % 3) wall(lights, t, 9.981, 0, -0.064, 0.033, 0.016, 0x90abc6)
    }
    if (docking) {
      pier(frame, lights, beacons, a)
      continue
    }

    frame.arc(
      [
        [8.65, top + 0.061, carbon],
        [9.36, top + 0.061, steel],
        [9.36, top - 0.02, carbon],
        [8.65, top - 0.02, steel],
      ],
      a - 0.111,
      a + 0.111,
    )
    for (const s of signs) {
      const center = a + s * 0.079
      const color = (i + s) % 7 === 0 ? copper : panel
      frame.arc(
        [
          [8.63, top + 0.095, zinc],
          [8.721, top + 0.152, color],
          [9.33, top + 0.152, steel],
          [9.442, top + 0.072, carbon],
          [9.442, top - 0.02, carbon],
          [8.63, top - 0.02, steel],
        ],
        center - 0.031,
        center + 0.031,
        2,
      )
      if ((i + s) % 3) {
        deck(frame, center, 9.02, 0, top + 0.154, 0.17, 0.24, steel)
        for (let n = 0; n < 6; n++) deck(frame, center, 8.84 + n * 0.072, 0, top + 0.155, 0.143, 0.022, joint)
      }
    }
    if (logo) {
      registry(frame, lights, a)
    } else {
      for (let k = 0; k < 3; k++) {
        const r = 8.779 + k * 0.244
        frame.beam(
          local(a, r, top + 0.103, -0.34),
          local(a, r, top + 0.103, 0.34),
          0.093,
          k === 1 && i % 2 ? steel : ceramic,
          8,
        )
      }
      for (const s of signs) frame.box(a, 9.024, s * 0.24, top + 0.13, 0.81, 0.056, 0.163, carbon)
    }
    for (let k = 0; k < 8; k++) {
      if (i % 4 === 1 && k > 2) continue
      deck(lights, a + 0.027 * (k - 3.5), 8.534, 0, top + 0.004, 0.068, 0.019, i % 4 ? white : amber)
    }
  }
}

function bearing(frame: Fabrication, rotor: Fabrication, lights: Fabrication) {
  frame.arc([
    [5.26, 0.168, steel],
    [5.31, 0.297, zinc],
    [5.81, 0.297, steel],
    [5.94, 0.146, carbon],
    [5.94, -0.21, steel],
    [5.32, -0.21, joint],
  ])
  rotor.arc([
    [4.78, 0.063, zinc],
    [4.99, 0.232, steel],
    [5.19, 0.232, joint],
    [5.19, -0.161, steel],
    [4.91, -0.161, carbon],
    [4.78, -0.053, joint],
  ])
  for (let i = 0; i < 36; i++) {
    const a = (i * tau) / 36
    frame.arc(
      [
        [5.35, 0.327, ceramic],
        [5.68, 0.327, zinc],
        [5.68, 0.29, carbon],
        [5.35, 0.29, steel],
      ],
      a - 0.08,
      a + 0.08,
      4,
    )
    if (i % 3 === 0) {
      frame.box(a, 5.42, 0, 0.34, 0.645, 0.28, 0.168, steel)
      frame.box(a, 5.43, 0, 0.455, 0.429, 0.245, 0.081, ceramic)
    }
    rotor.box(a, 5.088, 0, 0.237, 0.126, 0.41, 0.038, i % 6 ? carbon : copper)
    for (let k = 0; k < 3; k++)
      deck(lights, a, 5.09, (k - 1) * 0.115, 0.259, 0.039, 0.028, i % 3 ? amber : white)
  }
}

export function createHarbor() {
  const root = new THREE.Group()
  root.name = 'Orbital harbour'
  const yard = new THREE.Group(),
    bearingRing = new THREE.Group()
  const frame = new Fabrication(),
    rotor = new Fabrication()
  const lamps = new Fabrication(),
    marks = new Fabrication(),
    beacons = new Fabrication()
  torus(frame, lamps, beacons)
  bridges(frame, lamps)
  bearing(frame, rotor, marks)
  const hull = surface()
  const steady = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.4, 2.4), vertexColors: true })
  const pulse = new THREE.MeshBasicMaterial({ vertexColors: true })
  yard.add(frame.mesh(hull), lamps.mesh(steady), beacons.mesh(pulse))
  bearingRing.add(rotor.mesh(hull), marks.mesh(steady))
  root.add(yard, bearingRing)
  function update(t: number, clock: number) {
    yard.rotation.z = t * 0.009 + clock * 0.006
    bearingRing.rotation.z = -t * 0.039 - clock * 0.021
    pulse.color.setScalar(0.28 + 7 * Math.pow(Math.max(0, Math.cos(t * 3.1 + clock * 2.2)), 10))
  }
  return { root, update }
}

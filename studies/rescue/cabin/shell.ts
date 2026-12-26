import * as THREE from 'three'
import { randomStream } from './surfaces'

const V = THREE.Vector3
type Point = THREE.Vector3
const x0 = 0.798,
  y0 = 0.762
export const slope = Math.tan((28 * Math.PI) / 180)

// Faces carry linear vertex tint, including baked contact shadows in seams and recesses.
// Sharing these attributes lets all mechanical parts of a door use a single draw.
class Batch {
  private p: number[] = []
  private uv: number[] = []
  private color: number[] = []
  private indices: number[] = []
  private rgb = new THREE.Color()

  face(a: Point, b: Point, c: Point, d: Point, color: number, uv?: number[]) {
    const base = this.p.length / 3
    this.rgb.setHex(color)
    for (const { x, y, z } of [a, b, c, d]) {
      this.p.push(x, y, z)
      this.color.push(this.rgb.r, this.rgb.g, this.rgb.b)
      if (!uv) this.uv.push((x + z * 0.4) * 5, (y - z * 0.62) * 5)
    }
    if (uv) this.uv.push(...uv)
    this.indices.push(base, base + 1, base + 2, base, base + 2, base + 3)
  }

  build() {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2))
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.color, 3))
    g.setIndex(this.indices)
    g.computeVertexNormals()
    return g
  }
}

const black = 0x11151a,
  shadow = 0x090b0d,
  steel = 0x75797c,
  edge = 0xbcb9af
const boot = 0x24292f,
  graphite = 0x494e54,
  oxide = 0xa9602b,
  ivory = 0xd4c4a9
const fullUV = [0, 0, 1, 0, 1, 1, 0, 1]

export function hatch(aspect: number, left: boolean) {
  const metal = new Batch(),
    signs = new Batch(),
    amber = new Batch(),
    alarm = new Batch()
  const bloom = new Batch(),
    pulse = new Batch()
  const random = randomStream(left ? 320 : 125)
  const sideRatio = Math.min(1.4, aspect)
  const chamfer = Math.min(0.167, aspect * 0.24)

  // Each cross section is projected at its actual eye distance. The bolted window surround
  // therefore keeps its clear area as well as a real, recessed reveal on a vertical phone.
  function outline(offset: number, depth: number) {
    const w = aspect * x0 + offset * sideRatio,
      h = y0 + offset
    const cut = chamfer + offset * 0.44
    const f = depth * slope
    return [
      new V(0.001, h * f, -depth),
      new V((w - cut) * f, h * f, -depth),
      new V(w * f, (h - cut) * f, -depth),
      new V(w * f, (cut - h) * f, -depth),
      new V((w - cut) * f, -h * f, -depth),
      new V(0.001, -h * f, -depth),
    ]
  }

  const profile = [
    [0, 0.922, black],
    [0, 0.867, boot],
    [0.004, 0.86, 0x827a69],
    [0.011, 0.855, boot],
    [0.017, 0.85, black],
    [0.022, 0.85, shadow],
    [0.024, 0.847, steel],
    [0.027, 0.844, edge],
    [0.033, 0.841, 0x968675],
    [0.041, 0.84, 0x63564d],
    [0.045, 0.841, black],
    [0.049, 0.842, shadow],
    [0.054, 0.838, steel],
    [0.059, 0.834, edge],
    [0.084, 0.834, graphite],
    [0.089, 0.838, boot],
    [0.093, 0.838, shadow],
    [0.098, 0.815, black],
    [0.105, 0.799, 0x383335],
    [0.11, 0.796, 0x756451],
    [0.122, 0.796, graphite],
    [0.128, 0.802, shadow],
    [0.17, 0.802, black],
    [0.175, 0.784, boot],
    [0.198, 0.764, black],
    [0.222, 0.742, graphite],
    [0.226, 0.74, steel],
    [0.236, 0.74, boot],
    [0.243, 0.747, shadow],
    [0.31, 0.68, black],
    [0.37, 0.65, graphite],
    [0.379, 0.646, edge],
    [0.55, 0.61, boot],
    [0.78, 0.47, graphite],
  ]
  let prev = outline(profile[0][0], profile[0][1])
  for (const [r, z, tint] of profile.slice(1)) {
    const next = outline(r, z)
    for (let j = 0; j < 5; j++) metal.face(prev[j], prev[j + 1], next[j + 1], next[j], tint)
    // Close the cut ends. They are only seen obliquely as the hatches part.
    const back = (v: Point) => new V(v.x, v.y * (-0.935 / v.z), -0.935)
    metal.face(prev[0], next[0], back(next[0]), back(prev[0]), boot)
    metal.face(next[5], prev[5], back(prev[5]), back(next[5]), boot)
    prev = next
  }

  // Local bases along the two horizontal, two diagonal and one side rail.
  for (let j = 0; j < 5; j++) {
    const side = j === 2,
      diagonal = j % 2 === 1
    const widthScale = side ? sideRatio : diagonal ? (sideRatio + 1) / 2 : 1
    const base = outline(0.068, 0.834)
    const length = base[j].distanceTo(base[j + 1])
    const u = base[j + 1].clone().sub(base[j]).normalize(),
      v = new V(-u.y, u.x, 0)
    const point = (t: number, r: number, depth: number) => {
      const row = outline(r, depth)
      return row[j].lerp(row[j + 1], t)
    }
    const p = (center: Point, x: number, y: number, z = 0) => {
      const out = center.clone().addScaledVector(u, x).addScaledVector(v, y)
      out.z += z
      return out
    }
    function strip(batch: Batch, center: Point, w: number, h: number, color: number, uv?: number[]) {
      batch.face(p(center, -w, -h), p(center, w, -h), p(center, w, h), p(center, -w, h), color, uv)
    }
    function plate(center: Point, w: number, h: number, bevel: number, color: number, depth = 0.014) {
      const corners = (a: number, b: number, z: number) => {
        const c = Math.min(a * 0.6, b * 0.52, bevel * 2.2)
        return [
          p(center, -a + c, -b, z),
          p(center, a - c, -b, z),
          p(center, a, -b + c, z),
          p(center, a, b - c, z),
          p(center, a - c, b, z),
          p(center, -a + c, b, z),
          p(center, -a, b - c, z),
          p(center, -a, -b + c, z),
        ]
      }
      const rim = corners(w, h, -bevel)
      const foot = corners(w, h, -depth)
      const top = corners(w - bevel, h - bevel, 0)
      for (let k = 0; k < 8; k++) {
        const n = (k + 1) % 8
        metal.face(foot[k], foot[n], rim[n], rim[k], boot)
        metal.face(rim[k], rim[n], top[n], top[k], k === 0 || k === 7 ? edge : steel)
      }
      metal.face(top[0], top[1], top[4], top[5], color)
      metal.face(top[1], top[2], top[3], top[4], color)
      metal.face(top[5], top[6], top[7], top[0], color)
    }
    function bolt(center: Point, r: number) {
      // Raised washer, cut hex socket, dark inset. Vary head rotation between fixings.
      const a = random() * Math.PI
      const ring = (count: number, radius: number, z: number) =>
        Array.from({ length: count }, (_, n) => {
          const t = a + (2 * Math.PI * n) / count
          return p(center, Math.cos(t) * radius * r, Math.sin(t) * radius * r, z * r)
        })
      const outer = ring(12, 1, 0),
        bevel = ring(12, 0.78, 0.4)
      const socket = ring(6, 0.4, 0.4),
        hex = ring(6, 0.31, 0.24)
      for (let k = 0; k < 12; k++) {
        const n = (k + 1) % 12
        metal.face(outer[k], outer[n], bevel[n], bevel[k], k < 6 ? steel : edge)
        metal.face(bevel[k], bevel[n], socket[n >> 1], socket[k >> 1], 0xaaa593)
      }
      for (let k = 0; k < 6; k++) {
        const n = (k + 1) % 6
        metal.face(socket[k], socket[n], hex[n], hex[k], black)
      }
      metal.face(hex[0], hex[1], hex[2], hex[3], shadow)
      metal.face(hex[3], hex[4], hex[5], hex[0], shadow)
    }
    function label(center: Point, row: number, w: number) {
      const x = left !== (j === 4) ? 1 : 0
      const y = 1 - row / 4
      const a = j === 4 ? y : y - 0.25,
        b = j === 4 ? y - 0.25 : y
      strip(signs, center, w, w / 4, ivory, [x, a, 1 - x, a, 1 - x, b, x, b])
    }
    const count = Math.max(2, Math.ceil(length / 0.057))
    for (let k = 0; k < count; k++) {
      const t = (k + 0.5) / count
      const s = 0.0039 * Math.min(1, widthScale)
      const origin = point(t, 0.071, 0.8339)
      strip(metal, origin, s * 1.24, s * 1.25, boot)
      bolt(p(origin, 0, 0, 0.00015), s)
    }

    // Recessed guides run underneath the structural ribs. Shorter red units share
    // the same housings but have separate intensity animation.
    const spacing = length * 0.93
    const groups = diagonal ? 1 : Math.max(1, Math.round(length / 0.19))
    const segment = spacing / groups
    for (let i = 0; i < groups; i++) {
      const t = (i + 0.5) / groups
      const hot = diagonal || (side && i === groups - 1)
      const center = point(t, 0.105, 0.75)
      const h = Math.min(1, widthScale) * (diagonal ? 0.0046 : 0.0038)
      const w = segment * (diagonal ? 0.25 : 0.305)
      plate(center, w, h, 0.00065, black, 0.005)
      const lens = p(center, 0, 0, 0.0002)
      const live = diagonal || (side && (!left || i > 0)) || (!side && (groups === 1 || i % 2 === 0))
      if (live) {
        strip(hot ? alarm : amber, lens, w * 0.91, h * 0.44, 0xffffff)
        strip(hot ? pulse : bloom, p(lens, 0, 0, 0.008), w * 1.85, h * 8.5, 0xffffff, fullUV)
      } else {
        strip(metal, lens, w * 0.91, h * 0.44, 0x544a45)
      }
      for (let n = -2; n <= 2; n++) {
        strip(metal, p(center, n * w * 0.34, 0, 0.0004), 0.00047, h * 0.67, boot)
      }
      const cap = point(t, 0.183, 0.758)
      const hh = 0.019 * widthScale,
        ww = segment * 0.432
      plate(cap, ww, hh, 0.0024, diagonal ? oxide : (i + j + Number(left)) % 3 ? graphite : 0x816549, 0.027)
      for (const sign of [-1, 1]) {
        bolt(p(cap, sign * (ww - 0.008), 0, 0.00012), Math.min(hh * 0.34, 0.0047))
      }
      const face = p(cap, 0, 0, 0.0003)
      if (!diagonal && (i + Number(left)) % 3 === 0) {
        const sw = ww * 0.53
        strip(metal, face, sw, hh * 0.55, black)
        const fins = Math.max(5, Math.round(sw * 220))
        for (let k = 0; k < fins; k++) {
          const x = sw * (((k + 0.5) * 2) / fins - 1)
          const b = (sw / fins) * 0.46
          metal.face(
            p(face, x - b, -hh * 0.49),
            p(face, x + b, -hh * 0.49, 0.0014),
            p(face, x + b, hh * 0.49, 0.0014),
            p(face, x - b, hh * 0.49),
            steel,
          )
        }
      } else if (diagonal || (side && i === 1)) {
        const pitch = Math.min(0.009, ww * 0.23)
        const h = hh * 0.51
        for (let k = -2; k <= 2; k++) {
          const x = k * pitch
          metal.face(
            p(face, x - pitch * 0.58, -h),
            p(face, x - pitch * 0.13, -h),
            p(face, x + pitch * 0.58, h),
            p(face, x + pitch * 0.13, h),
            boot,
          )
        }
      } else if (side || i === 1 || groups === 1) {
        const row = j === 4 ? 1 : side ? 3 : left ? 0 : 2
        label(face, row, Math.min(ww * 0.64, hh * 2.94))
      } else {
        plate(face, ww * 0.64, hh * 0.58, 0.0015, boot)
        const key = p(face, 0, 0, 0.0015)
        plate(key, ww * 0.54, hh * 0.39, 0.00095, 0x645648)
        for (let k = -5; k <= 5; k++) {
          strip(metal, p(key, k * ww * 0.08, 0, 0.0001), 0.0009, hh * 0.21, black)
        }
      }
    }

    if (diagonal) continue
    // A bundled loom with strain reliefs runs across the damaged side.
    if (side || j === (left ? 4 : 0)) {
      for (let n = 0; n < 3; n++) {
        const radius = (n === 2 ? 0.0031 : 0.00225) * Math.min(1, widthScale)
        const wireColor = [boot, 0x914f2d, black][n]
        const loose = left && side && n !== 0
        const path = new THREE.CatmullRomCurve3(
          loose
            ? [
                point(0.39, 0.34, 0.681),
                point(0.293, 0.221 - n * 0.029, 0.651),
                point(0.17, 0.134 - n * 0.026, 0.64),
                point(0.1, 0.11, 0.651),
                point(0.023 + n * 0.012, 0.1 + n * 0.009, 0.672),
              ]
            : [
                point(0.06, 0.29, 0.672),
                point(0.19, 0.246 + 0.018 * n, 0.694),
                point(0.46, 0.213 + 0.019 * n, 0.694 - n * 0.003),
                point(0.61, 0.213 + 0.019 * n, 0.698 - n * 0.002),
                point(0.84, 0.245 + 0.018 * n, 0.686),
                point(0.94, 0.35, 0.662),
              ],
        )
        const wire = new THREE.TubeGeometry(path, 26, radius, 8, false)
        const pos = wire.getAttribute('position')
        const vert = (i: number) => new V().fromBufferAttribute(pos, i)
        for (let i = 0; i < 26; i++) {
          for (let k = 0; k < 8; k++) {
            const a = i * 9 + k
            const finish = loose && i > 23 ? 0xf0ac66 : i === 9 || i === 16 ? steel : wireColor
            metal.face(vert(a), vert(a + 9), vert(a + 10), vert(a + 1), finish)
          }
        }
        wire.dispose()
      }
    }

    for (let k = 0; k <= groups; k++) {
      const t = k / groups
      const w = Math.min(segment * 0.064, 0.012)
      const h = 0.029 * widthScale
      const rib = point(t, 0.191, 0.717)
      plate(rib, w, h, 0.0024, k % 2 ? 0x796c59 : 0x826550, 0.039)
      plate(p(rib, 0, h * 0.3, 0.002), w * 0.8, h * 0.48, 0.001, graphite)
      bolt(p(rib, 0, -h * 0.51, 0.0001), w * 0.48)
    }
  }
  return {
    structure: metal.build(),
    printing: signs.build(),
    strip: amber.build(),
    warning: alarm.build(),
    glow: bloom.build(),
    beacon: pulse.build(),
  }
}

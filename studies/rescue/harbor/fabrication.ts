import * as THREE from 'three'

type Point = THREE.Vector3
type CrossSection = [radius: number, height: number, finish: number][]
export const tau = Math.PI * 2

export function local(angle: number, r: number, z: number, along = 0) {
  const x = Math.cos(angle),
    y = Math.sin(angle)
  return new THREE.Vector3(x * r - y * along, y * r + x * along, z)
}

// Bake the pressure shells, radiators, frame and machinery into one indexed mesh
// per moving assembly. Hard edges stay split; circumferential normals are continuous.
export class Fabrication {
  private positions: number[] = []
  private colors: number[] = []
  private uv: number[] = []
  private indices: number[] = []
  private palette = new Map<number, THREE.Color>()

  private vertex(p: Point, color: number, u: number, v: number) {
    let tint = this.palette.get(color)
    if (!tint) {
      tint = new THREE.Color(color)
      this.palette.set(color, tint)
    }
    this.positions.push(p.x, p.y, p.z)
    this.colors.push(tint.r, tint.g, tint.b)
    this.uv.push(u, v)
    return this.positions.length / 3 - 1
  }

  private panel(a: number, b: number, c: number, d: number) {
    this.indices.push(a, b, d, b, c, d)
  }

  face(a: Point, b: Point, c: Point, d: Point, color: number) {
    const u = a.distanceTo(b) * 0.85,
      v = b.distanceTo(c) * 0.85
    this.panel(
      this.vertex(a, color, 0, 0),
      this.vertex(b, color, u, 0),
      this.vertex(c, color, u, v),
      this.vertex(d, color, 0, v),
    )
  }

  // Revolve a clockwise radial/axial cross section about Z. A partial arc also
  // receives machined end caps, visible through the gaps between segments.
  arc(profile: CrossSection, start = 0, end = tau, steps = Math.ceil((end - start) * 25)) {
    const circumference = Math.round(profile[0][0] * tau * 0.85) / tau
    let row = 0
    for (let k = 0; k < profile.length; k++) {
      const [r, z, color] = profile[k]
      const [rr, zz] = profile[(k + 1) % profile.length]
      const next = row + Math.hypot(rr - r, zz - z) * 0.85
      for (let n = 0; n <= steps; n++) {
        const a = start + ((end - start) * n) / steps
        const base = this.vertex(local(a, r, z), color, a * circumference, row)
        this.vertex(local(a, rr, zz), color, a * circumference, next)
        if (n) this.panel(base - 2, base - 1, base + 1, base)
      }
      row = next
    }
    if (end - start >= tau - 0.0001) return
    for (const a of [start, end]) {
      const base = this.positions.length / 3
      for (const [r, z] of profile) this.vertex(local(a, r, z), 0x49515c, r, z)
      for (let i = 1; i < profile.length - 1; i++) {
        if (a === start) this.indices.push(base, base + i + 1, base + i)
        else this.indices.push(base, base + i, base + i + 1)
      }
    }
  }

  box(
    a: number,
    r: number,
    offset: number,
    z: number,
    depth: number,
    width: number,
    height: number,
    color: number,
  ) {
    const u = depth / 2,
      v = width / 2
    const ring = (h: number) => [
      local(a, r - u, h, offset - v),
      local(a, r + u, h, offset - v),
      local(a, r + u, h, offset + v),
      local(a, r - u, h, offset + v),
    ]
    const top = ring(z + height / 2),
      foot = ring(z - height / 2)
    this.face(top[0], top[1], top[2], top[3], color)
    this.face(foot[3], foot[2], foot[1], foot[0], color)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      this.face(foot[i], foot[j], top[j], top[i], color)
    }
  }

  beam(a: Point, b: Point, radius: number, color: number, sides = 4) {
    const axis = b.clone().sub(a).normalize()
    const u = Math.abs(axis.z) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1)
    u.cross(axis).normalize()
    const v = axis.clone().cross(u)
    const ends: number[] = []
    const length = a.distanceTo(b)
    for (let i = 0; i <= sides; i++) {
      const t = (tau * (i + 0.5)) / sides
      const d = new THREE.Vector3()
        .addScaledVector(u, Math.cos(t) * radius)
        .addScaledVector(v, Math.sin(t) * radius)
      const n = this.vertex(d.clone().add(a), color, i * radius, 0)
      this.vertex(d.add(b), color, i * radius, length)
      if (i) this.panel(n - 2, n, n + 1, n - 1)
      if (i === sides) break
      ends.push(n)
    }
    if (sides <= 4) return
    for (let i = 1; i < sides - 1; i++) {
      this.indices.push(ends[0], ends[i + 1], ends[i])
      this.indices.push(ends[0] + 1, ends[i] + 1, ends[i + 1] + 1)
    }
  }

  mesh(material: THREE.Material) {
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3))
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3))
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2))
    geometry.setIndex(this.indices)
    geometry.computeVertexNormals()
    return new THREE.Mesh(geometry, material)
  }
}

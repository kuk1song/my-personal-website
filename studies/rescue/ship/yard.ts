import * as THREE from 'three'

type Point = [x: number, y: number, z: number]
type UV = [u: number, v: number]
type Ring = [z: number, halfWidth: number, halfHeight: number, y?: number]
type Chord = [x: number, y: number, leadingEdge: number, trailingEdge: number, halfThickness: number]
type Corner = [point: Point, normal: Point]
type Batch = {
  position: number[]
  normal: number[]
  uv: number[]
  index: number[]
}
const tau = Math.PI * 2
const difference = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const unit = (a: Point): Point => {
  const d = Math.hypot(a[0], a[1], a[2]) || 1
  return [a[0] / d, a[1] / d, a[2] / d]
}
const cross = (a: Point, b: Point): Point =>
  unit([a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]])
const signedPower = (x: number, k: number) => Math.sign(x) * Math.pow(Math.abs(x), k)
const planeUV: UV[] = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
]

// All hull elements are static relative to one another. Bake directly into a single
// indexed vertex stream per finish, including the pipes and individual thermal fins.
export function shipyard<T extends string>(finishes: Record<T, THREE.Material>) {
  const batches = new Map<T, Batch>()
  function face(id: T, points: Point[], normals?: Point[], mapped = false) {
    let batch = batches.get(id)
    if (!batch) {
      batch = { position: [], normal: [], uv: [], index: [] }
      batches.set(id, batch)
    }
    const { position, normal, uv, index } = batch
    const base = position.length / 3
    const a = points[0],
      b = points[1],
      c = points[2]
    const n = cross(difference(b, a), difference(c, a))
    const [nx, ny, nz] = n.map(Math.abs)
    // Project in ship space at a consistent scale so hatches of different sizes
    // have matching rivets and tile density.
    const u = nx > ny && nx > nz ? 2 : 0
    const v = ny >= nx && ny > nz ? 2 : 1
    const scale = id === 'tiles' ? 1.04 : 0.346
    for (let i = 0; i < points.length; i++) {
      const point = points[i],
        direction = normals?.[i] ?? n
      position.push(...point)
      normal.push(...direction)
      if (mapped) uv.push(...planeUV[i])
      else uv.push(point[u] * scale, point[v] * scale)
    }
    index.push(base, base + 1, base + 2)
    if (points.length === 4) index.push(base, base + 2, base + 3)
  }

  function box(id: T, x: number, y: number, z: number, w: number, h: number, l: number) {
    const a = w * 0.5,
      b = h * 0.5,
      c = l * 0.5
    const near: Point[] = [
      [x - a, y - b, z - c],
      [x + a, y - b, z - c],
      [x + a, y + b, z - c],
      [x - a, y + b, z - c],
    ]
    const far: Point[] = near.map(([x, y]) => [x, y, z + c])
    face(id, near)
    face(id, far)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      face(id, [near[i], near[j], far[j], far[i]])
    }
  }

  // Rounded pressure shells from superelliptical hull stations. Keep discontinuities
  // along Z for machined lips but interpolate each curved cross section.
  function loft(id: T, x: number, stations: Ring[], exponent = 0.48, count = 24, capped = true) {
    const sections = stations.map(([z, w, h, y = 0]) =>
      Array.from({ length: count }, (_, i): Point => {
        const angle = (tau * (i + 0.5)) / count
        return [
          x + w * signedPower(Math.cos(angle), exponent),
          y + h * signedPower(Math.sin(angle), exponent),
          z,
        ]
      }),
    )
    function edge(section: Point[], other: Point[], reverse: boolean): Corner[] {
      return section.map((p, i) => {
        const tangent = difference(section[(i + 1) % count], section[(i + count - 1) % count])
        const axial = reverse ? difference(p, other[i]) : difference(other[i], p)
        return [p, cross(tangent, axial)]
      })
    }
    for (let k = 1; k < sections.length; k++) {
      const near = sections[k - 1],
        far = sections[k]
      const a = edge(near, far, false),
        b = edge(far, near, true)
      for (let i = 0; i < count; i++) {
        const j = (i + 1) % count
        face(id, [a[i][0], a[j][0], b[j][0], b[i][0]], [a[i][1], a[j][1], b[j][1], b[i][1]])
      }
    }
    if (!capped) return
    for (const k of [0, sections.length - 1]) {
      const [z, , , y = 0] = stations[k]
      const line = sections[k]
      for (let i = 0; i < count; i++) face(id, [[x, y, z], line[i], line[(i + 1) % count]])
    }
  }

  // Cylindrical or flared sections along the two main engine axes.
  function ring(id: T, x: number, y: number, profile: [z: number, r: number][], count = 40) {
    loft(
      id,
      x,
      profile.map(([z, r]) => [z, r, r, y]),
      1,
      count,
      false,
    )
  }

  function wing(id: T, sign: number, stations: Chord[]) {
    const strips = stations.map(([X, y, a, b, h]): Point[] => {
      const x = sign * X
      const inset = Math.min((b - a) * 0.22, h * 2)
      return [
        [x, y, a],
        [x, y + h, a + inset],
        [x, y + h, b - inset],
        [x, y, b],
        [x, y - h, b - inset],
        [x, y - h, a + inset],
      ]
    })
    for (let k = 1; k < strips.length; k++) {
      const a = strips[k - 1],
        b = strips[k]
      for (let i = 0; i < 6; i++) {
        const j = (i + 1) % 6
        face(id, [a[i], b[i], b[j], a[j]])
      }
    }
    for (const line of [strips[0], strips[strips.length - 1]]) {
      for (let i = 1; i < 5; i++) face(id, [line[0], line[i], line[i + 1]])
    }
  }

  function pipe(id: T, path: Point[], radius: number, sides = 6) {
    for (let k = 1; k < path.length; k++) {
      const a = path[k - 1],
        b = path[k]
      const dir = unit(difference(b, a))
      const u = cross(dir, Math.abs(dir[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])
      const v = cross(dir, u)
      const radial = Array.from({ length: sides }, (_, i): Point => {
        const phase = (tau * i) / sides
        const c = Math.cos(phase),
          s = Math.sin(phase)
        return [u[0] * c + v[0] * s, u[1] * c + v[1] * s, u[2] * c + v[2] * s]
      })
      const offset = (p: Point, r: Point): Point => [
        p[0] + radius * r[0],
        p[1] + radius * r[1],
        p[2] + radius * r[2],
      ]
      for (let i = 0; i < sides; i++) {
        const r = radial[i],
          s = radial[(i + 1) % sides]
        face(id, [offset(a, r), offset(a, s), offset(b, s), offset(b, r)], [r, s, s, r])
      }
    }
  }

  function registry(corners: [Point, Point, Point, Point]) {
    face('mark' as T, corners, undefined, true)
  }

  function assemble(group: THREE.Group) {
    for (const [id, batch] of batches) {
      const shape = new THREE.BufferGeometry()
      shape.setIndex(batch.index)
      shape.setAttribute('position', new THREE.Float32BufferAttribute(batch.position, 3))
      shape.setAttribute('normal', new THREE.Float32BufferAttribute(batch.normal, 3))
      shape.setAttribute('uv', new THREE.Float32BufferAttribute(batch.uv, 2))
      shape.computeBoundingSphere()
      const mesh = new THREE.Mesh(shape, finishes[id])
      mesh.name = 'KUKI 01 / ' + id
      group.add(mesh)
    }
    batches.clear()
  }
  return { loft, ring, wing, box, pipe, registry, assemble }
}

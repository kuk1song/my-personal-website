// Hull stations are defined from nose (-Z) to tail. Z is positive towards the camera.
type V = [number, number, number]
type Station = [z: number, halfWidth: number, halfHeight: number, y?: number]
type Range = { first: number; count: number }
const tau = Math.PI * 2
const { cos, sin, pow } = Math
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const unit = (a: V): V => {
  const size = Math.hypot(...a) || 1
  return [a[0] / size, a[1] / size, a[2] / size]
}
function normal(a: V, b: V, c: V): V {
  const u = sub(b, a),
    v = sub(c, a)
  return unit([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]])
}

export function buildGeometry() {
  const data: number[] = []
  // Store flat normals on the hull. Rock surfaces interpolate their own normals.
  function tri(a: V, b: V, c: V, id: number, n = normal(a, b, c), nb = n, nc = n) {
    data.push(...a, ...n, id, ...b, ...nb, id, ...c, ...nc, id)
  }
  function quad(a: V, b: V, c: V, d: V, id: number) {
    tri(a, b, c, id)
    tri(a, c, d, id)
  }
  let first = 0
  function range(): Range {
    const end = data.length / 7
    const result = { first, count: end - first }
    first = end
    return result
  }

  function loft(x: number, stations: Station[], material: number, segments = 8) {
    const points = stations.map(([z, w, h, y = 0]) =>
      Array.from({ length: segments }, (_, i): V => {
        const a = (tau * (i + 0.5)) / segments
        return [x + cos(a) * w, y + sin(a) * h, z]
      }),
    )
    for (let i = 0; i < segments; i++) {
      const j = (i + 1) % segments
      for (let k = 1; k < points.length; k++) {
        const a = points[k - 1],
          b = points[k]
        quad(a[i], a[j], b[j], b[i], material)
      }
      for (const k of [0, points.length - 1]) {
        const [z, , , y = 0] = stations[k]
        tri([x, y, z], points[k][i], points[k][j], material)
      }
    }
  }
  function box(x: number, y: number, z: number, w: number, h: number, l: number, material: number) {
    const a = w * 0.707107,
      b = h * 0.707107
    loft(
      x,
      [
        [z - l / 2, a, b, y],
        [z + l / 2, a, b, y],
      ],
      material,
      4,
    )
  }
  // Sweep a foil with a bevelled leading edge along the x axis.
  function foil(
    x: number,
    y: number,
    z: number,
    X: number,
    Y: number,
    Z: number,
    w: number,
    W: number,
    h: number,
    mat: number,
  ) {
    const section = (x: number, y: number, z: number, w: number, h: number): V[] => [
      [x, y, z - w / 2],
      [x, y + h, z - w * 0.36],
      [x, y + h, z + w * 0.44],
      [x, y, z + w / 2],
      [x, y - h, z + w * 0.44],
      [x, y - h, z - w * 0.36],
    ]
    const a = section(x, y, z, w, h),
      b = section(X, Y, Z, W, h * 0.46)
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length
      quad(a[i], a[j], b[j], b[i], mat)
      tri([x, y, z], a[i], a[j], mat)
      tri([X, Y, Z], b[i], b[j], mat)
    }
  }

  // Twin nacelle cargo tug: pressure hull, dorsal glass, radiator roots, wingtip strobes.
  loft(
    0,
    [
      [-2.8, 0.12, 0.08],
      [-2.51, 0.34, 0.19],
      [-1.42, 0.51, 0.34],
      [1.55, 0.59, 0.44],
      [1.9, 0.45, 0.37],
    ],
    2,
  )
  loft(
    0,
    [
      [-2.42, 0.16, 0.03, 0.19],
      [-1.71, 0.32, 0.18, 0.285],
      [-1.14, 0.3, 0.11, 0.32],
    ],
    5,
  )
  loft(
    0,
    [
      [-1.57, 0.352, 0.16, 0.298],
      [-1.49, 0.355, 0.16, 0.298],
    ],
    1,
  )
  loft(
    0,
    [
      [-1.15, 0.42, 0.18, 0.27],
      [-0.81, 0.42, 0.21, 0.27],
      [0.7, 0.32, 0.17, 0.34],
      [1.4, 0.31, 0.05, 0.391],
    ],
    1,
  )
  for (let i = 0; i < 12; i++) {
    box(0, 0.468 + i * 0.001, -0.84 + i * 0.119, 0.44, 0.066, 0.085, i % 4 === 0 ? 1 : 0)
  }
  for (const s of [-1, 1]) {
    foil(0.27 * s, -0.033, -0.31, 2.52 * s, 0.1, 1.35, 2.9, 0.45, 0.105, 2)
    foil(0.3 * s, -0.017, 0.79, 2.28 * s, 0.09, 1.59, 1.61, 0.21, 0.094, 1)
    foil(0.35 * s, 0.043, 0.15, 1.11 * s, 0.07, 0.63, 1.37, 0.68, 0.054, 0)
    foil(1.38 * s, 0.108, 0.54, 2.33 * s, 0.125, 1.27, 1.12, 0.42, 0.048, 1)
    foil(1.83 * s, 0.11, 0.88, 2.04 * s, 0.128, 1.04, 0.98, 0.79, 0.084, 3)
    foil(2.42 * s, 0.1, 1.32, 2.56 * s, 0.16, 1.43, 0.57, 0.45, 0.045, 0)
    // Canted vertical stabilizer on the engine pylon.
    foil(1.21 * s, 0.17, 1.02, 1.69 * s, 0.898, 1.63, 1.44, 0.34, 0.063, 2)
    foil(1.56 * s, 0.72, 1.48, 1.64 * s, 0.838, 1.58, 0.63, 0.45, 0.047, 3)
    box(2.52 * s, 0.15, 1.44, 0.074, 0.071, 0.106, s < 0 ? 8 : 6)
    for (let i = 0; i < 5; i++) {
      box(0.67 * s, 0.05, -0.91 + i * 0.533, 0.4, 0.55, 0.49, i === 1 ? 3 : 2)
      box(0.67 * s, 0.339, -0.91 + i * 0.533, 0.27, 0.045, 0.36, 1)
      box(0.67 * s, 0.369, -0.87 + i * 0.533, 0.16, 0.036, 0.22, 0)
    }
    const x = 1.2 * s
    loft(
      x,
      [
        [-0.94, 0.035, 0.041],
        [-0.52, 0.244, 0.234],
        [0.28, 0.34, 0.36],
        [1.74, 0.34, 0.36],
        [2.12, 0.23, 0.26],
      ],
      1,
      12,
    )
    loft(
      x,
      [
        [-0.46, 0.267, 0.26],
        [0.15, 0.366, 0.36],
        [0.69, 0.363, 0.369],
      ],
      2,
      12,
    )
    loft(
      x,
      [
        [0.711, 0.373, 0.368],
        [0.855, 0.37, 0.369],
      ],
      3,
      12,
    )
    for (let i = 0; i < 6; i++) {
      const z = 1.02 + i * 0.126
      loft(
        x,
        [
          [z, 0.367, 0.376],
          [z + 0.069, 0.367, 0.376],
        ],
        i === 0 ? 4 : 0,
        12,
      )
    }
    loft(
      x,
      [
        [1.71, 0.336, 0.35],
        [1.97, 0.311, 0.312],
      ],
      2,
      12,
    )
    loft(
      x,
      [
        [1.98, 0.25, 0.25],
        [2.28, 0.329, 0.33],
      ],
      0,
      16,
    )
    for (let j = 0; j < 12; j++) {
      const a = (tau * j) / 12
      box(x + 0.285 * cos(a), 0.285 * sin(a), 2.13, 0.044, 0.044, 0.225, 1)
    }
    loft(
      x,
      [
        [2.283, 0.266, 0.266],
        [2.295, 0.253, 0.253],
      ],
      6,
      20,
    )
    loft(
      x,
      [
        [2.3, 0.22, 0.22],
        [2.308, 0.197, 0.197],
      ],
      7,
      20,
    )
    for (let i = 0; i < 3; i++) {
      box(0.302 * s, 0.143 - i * 0.136, 1.913, 0.12, 0.041, 0.045, i === 0 ? 6 : 1)
    }
  }
  box(0, 0.05, 1.95, 0.36, 0.38, 0.16, 0)
  for (let i = 0; i < 5; i++) box(0, 0.17 - i * 0.07, 2.04, 0.32, 0.036, 0.04, 1)
  const ship = range()
  quad([-1, -1, 0], [1, -1, 0], [1, 1, 0], [-1, 1, 0], 10)
  const glow = range()
  // Broken solar array, exposed crossbeams and sheared cabling.
  box(0, 0, 0, 0.98, 0.051, 1.46, 1)
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 4; j++) {
      if (i === 2 && j === 3) continue
      for (const s of [-1, 1]) box(0.306 * (i - 1), 0.033 * s, 0.351 * (j - 1.5), 0.289, 0.016, 0.323, 5)
    }
  box(-0.54, 0, -0.05, 0.08, 0.105, 2.32, 4)
  foil(0.44, 0, -0.64, 1.18, 0.37, -0.92, 0.17, 0.058, 0.024, 1)
  const panel = range()
  foil(-0.75, 0, -0.23, 0.56, 0.14, 0.12, 0.5, 0.99, 0.043, 2)
  foil(0.51, 0.12, 0.12, 0.76, -0.28, 0.19, 1, 0.46, 0.046, 4)
  const shard = range()

  // Different scales of relief are baked onto a closed, continuous surface.
  function asteroid(segments: number, seed: number) {
    const rings = segments / 2
    const row: V[][] = []
    for (let j = 0; j <= rings; j++) {
      row[j] = []
      const v = Math.PI * (j / rings - 0.5)
      for (let i = 0; i < segments; i++) {
        const u = (tau * i) / segments
        const x = cos(v) * cos(u),
          y = sin(v),
          z = cos(v) * sin(u)
        const ridge = (f: number) =>
          sin(f * x + seed + cos(y * f)) * sin(f * z + sin(f * x)) * cos(f * y + cos(f * z))
        const core = 1 + 0.22 * ridge(2.7) + 0.095 * ridge(6.3) + 0.062 * ridge(13.71) + 0.03 * ridge(24.4)
        const rim = Math.hypot(x - 0.26, y - 0.47, z - 0.831)
        const r =
          core - 0.128 * Math.exp(-pow(rim / 0.29, 4)) + 0.044 * Math.exp(-pow((rim - 0.35) / 0.09, 2))
        row[j].push([x * r * 1.14 + y * 0.14, y * r * 0.85, z * r * 0.94 + x * 0.09])
      }
    }
    const normals = row.map((line, j) =>
      line.map((p, i): V => {
        if (!j || j === rings) return unit(p)
        return normal(p, row[j + 1][i], line[(i + 1) % segments])
      }),
    )
    for (let j = 0; j < rings; j++)
      for (let i = 0; i < segments; i++) {
        const k = (i + 1) % segments
        const a = row[j],
          b = row[j + 1],
          n = normals[j],
          m = normals[j + 1]
        if (j !== 0) tri(a[i], b[i], a[k], 9, n[i], m[i], n[k])
        if (j !== rings - 1) tri(a[k], b[i], b[k], 9, n[k], m[i], m[k])
      }
    return range()
  }
  const boulder = asteroid(56, 1.8)
  const gravel = asteroid(20, 5.1)
  return { ship, glow, panel, shard, boulder, gravel, vertices: new Float32Array(data) }
}

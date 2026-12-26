import * as THREE from 'three'

const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const ease = (t: number) => t * t * (3 - 2 * t)

// Reuse a short periodic field throughout the belt. The rocks are sampled from
// different offsets to get distinct fracture planes without a large noise dependency.
function noiseField() {
  const data = new Float32Array(32768)
  let seed = 3187
  for (let i = 0; i < data.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0
    data[i] = seed / 2147483648
  }
  return (x: number, y: number, z: number) => {
    const i = Math.floor(x),
      j = Math.floor(y),
      k = Math.floor(z)
    const ax = i & 31,
      bx = (i + 1) & 31
    const ay = (j & 31) * 32,
      by = ((j + 1) & 31) * 32
    const az = (k & 31) * 1024,
      bz = ((k + 1) & 31) * 1024
    const u = ease(x - i),
      v = ease(y - j),
      w = ease(z - k)
    const a = lerp(data[ax + ay + az], data[bx + ay + az], u)
    const b = lerp(data[ax + by + az], data[bx + by + az], u)
    const c = lerp(data[ax + ay + bz], data[bx + ay + bz], u)
    const d = lerp(data[ax + by + bz], data[bx + by + bz], u)
    return lerp(lerp(a, b, v), lerp(c, d, v), w)
  }
}
const noise = noiseField()

// A welded cube sphere avoids longitude seams and concentrates no triangles
// at the poles. The index of each corner/edge is reused across faces.
export function sculpt(segments: number, id: number, wide: number, tall: number, deep: number) {
  const n = segments + 1
  const lookup = new Uint16Array(n * n * n)
  const count = 6 * segments * segments + 2
  const positions = new Float32Array(count * 3)
  const mineral = new Float32Array(count)
  const indices = new Uint16Array(segments * segments * 36)
  const offset = id * 4.29 + 0.276
  let cursor = 0,
    index = 0,
    bound = 0
  function place(i: number, j: number, k: number) {
    const key = (k * n + j) * n + i
    if (lookup[key]) return lookup[key] - 1
    const a = (i / segments) * 2 - 1,
      b = (j / segments) * 2 - 1,
      c = (k / segments) * 2 - 1
    const x = a * Math.sqrt(1 - (b * b + c * c) * 0.5 + (b * b * c * c) / 3)
    const y = b * Math.sqrt(1 - (a * a + c * c) * 0.5 + (a * a * c * c) / 3)
    const z = c * Math.sqrt(1 - (a * a + b * b) * 0.5 + (a * a * b * b) / 3)
    const u = x + offset,
      v = y + offset * 0.38,
      w = z - offset * 0.77
    const shelf = noise(u * 1.72, v * 1.72, w * 1.72)
    const fold = noise(u * 3.93, v * 3.93, w * 3.93)
    const ridge = noise(u * 8.83, v * 8.83, w * 8.83)
    const grain = noise(u * 18.7, v * 18.7, w * 18.7)
    const chip = noise(u * 34.7, v * 34.7, w * 34.7)
    // An angled fracture traverses the body. Several sheared faces cut through
    // the larger bulges before chips and pits break up the silhouette.
    const fault = Math.abs(y + x * 0.58 - z * 0.22 + 0.15 * fold + 0.055 * ridge + ((id % 3) - 1) * 0.14)
    const split = Math.max(0, 1 - fault * 9)
    const core = 1 + 0.253 * shelf + 0.106 * fold
    const cut = Math.min(
      core,
      0.824 / Math.max(0.1, x * 0.89 + y * 0.32 + z * 0.33),
      0.877 / Math.max(0.1, -y * 0.77 + z * 0.64),
    )
    const dx = x - 0.213,
      dy = y - 0.564,
      dz = z - 0.798
    const crater = Math.sqrt(dx * dx + dy * dy + dz * dz) + ridge * 0.06
    const pit = Math.max(0, 1 - crater * crater * 6.2)
    const lip = Math.max(0, 1 - Math.abs(crater - 0.409) * 9)
    const r =
      cut + 0.056 * ridge - 0.045 * Math.abs(grain) + 0.017 * chip - 0.085 * split - 0.146 * pit + 0.045 * lip
    const px = wide * (x + 0.108 * y) * r,
      py = tall * (y - 0.084 * z) * r,
      pz = deep * (z + 0.096 * x) * r
    positions[cursor * 3] = px
    positions[cursor * 3 + 1] = py
    positions[cursor * 3 + 2] = pz
    bound = Math.max(bound, px * px + py * py + pz * pz)
    mineral[cursor] = Math.max(
      0.2,
      0.88 + 0.21 * fold + 0.154 * ridge + 0.074 * chip - 0.48 * split - 0.36 * pit + 0.18 * lip,
    )
    lookup[key] = cursor + 1
    return cursor++
  }

  for (let axis = 0; axis < 3; axis++)
    for (const p of [0, segments]) {
      const face = new Uint16Array(n * n)
      for (let i = 0; i < n; i++)
        for (let j = 0; j < n; j++) {
          face[i + j * n] = axis === 0 ? place(p, i, j) : axis === 1 ? place(j, p, i) : place(i, j, p)
        }
      for (let i = 0; i < segments; i++)
        for (let j = 0; j < segments; j++) {
          const q = i + j * n
          const a = face[q],
            b = face[q + (p ? 1 : n)],
            c = face[q + (p ? n : 1)],
            d = face[q + 1 + n]
          indices[index++] = a
          indices[index++] = b
          indices[index++] = c
          indices[index++] = c
          indices[index++] = b
          indices[index++] = d
        }
    }
  // Trajectory planning uses a unit bounding sphere even for long, asymmetric shards.
  const scale = 1 / Math.sqrt(bound)
  for (let i = 0; i < positions.length; i++) positions[i] *= scale
  const geometry = new THREE.BufferGeometry()
  geometry.setIndex(new THREE.BufferAttribute(indices, 1))
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geometry.setAttribute('mineral', new THREE.BufferAttribute(mineral, 1))
  geometry.computeVertexNormals()
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1)
  return geometry
}

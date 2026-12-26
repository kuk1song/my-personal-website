import * as THREE from 'three'
import { sculpt } from './rocks/sculpt'
import { rockMaterial } from './rocks/surface'

type Pass = [
  peak: number,
  x: number,
  y: number,
  lead: number,
  depth: number,
  bearingX: number,
  bearingY: number,
  spin: number,
]
type Family = [segments: number, wide: number, tall: number, deep: number, passes: Pass[]]

// Peak coordinates are in screen half-widths and half-heights. Lead is the
// interval between the composed frame and crossing the eye plane. Bearings set
// the incoming vanishing points, grouped into three distinct families of debris.
const belt: Family[] = [
  [44, 1.09, 0.97, 0.99, [[14.6, -0.945, 0.632, 0.505, 1.77, -0.32, 0.16, 0.28]]],
  [44, 0.895, 1.21, 0.97, [[17.39, -0.947, -0.076, 0.496, 1.78, -0.39, 0.139, -0.44]]],
  [44, 0.851, 1.19, 1.04, [[17.52, 0.962, 0.151, 0.48, 1.754, 0.392, 0.218, 0.36]]],
  [44, 1.09, 0.976, 1.02, [[20.5, 0.964, -0.656, 0.545, 1.785, 0.465, 0.06, -0.31]]],
  [
    13,
    1.14,
    0.91,
    0.852,
    [
      [13.66, 0.814, 0.473, 0.39, 4.14, 0.39, 0.2, 0.77],
      [14.42, -0.57, -0.71, 0.364, 5.97, -0.25, 0.126, -0.67],
      [15.07, -0.29, 0.944, 0.441, 4.34, -0.037, 0.34, 0.64],
      [16.43, 0.782, -0.519, 0.381, 4.7, 0.35, 0.17, 0.81],
      [17.71, -0.143, 0.797, 0.29, 5.3, -0.152, 0.387, -0.62],
      [19.25, -0.755, 0.212, 0.426, 3.8, -0.4, 0.15, 0.61],
      [20.39, 0.777, 0.636, 0.355, 4.4, 0.49, 0.35, 0.58],
    ],
  ],
  [
    13,
    0.878,
    1.12,
    0.843,
    [
      [13.93, -0.824, 0.064, 0.39, 4.86, -0.38, 0.26, 0.56],
      [14.86, 0.671, -0.738, 0.444, 3.92, 0.291, 0.146, -0.85],
      [15.82, -0.633, 0.56, 0.401, 5.26, -0.375, 0.2, 0.58],
      [16.913, -0.518, 0.749, 0.325, 4.6, -0.214, 0.268, 0.71],
      [18.103, 0.62, 0.553, 0.413, 4.151, 0.411, 0.394, -0.76],
      [19.712, -0.584, -0.659, 0.404, 5.15, -0.3, 0.14, 0.62],
      [20.747, -0.746, 0.748, 0.416, 4.61, -0.441, 0.183, -0.48],
    ],
  ],
  [
    6,
    0.84,
    1.04,
    0.747,
    [
      [13.488, -0.586, 0.556, 0.322, 8.48, -0.3, 0.237, 1.21],
      [13.619, -0.501, 0.413, 0.317, 12.86, -0.343, 0.157, -1.45],
      [13.921, 0.649, 0.684, 0.348, 9.43, 0.23, 0.227, 1.12],
      [14.104, 0.783, 0.48, 0.414, 13.21, 0.312, 0.21, 1.44],
      [14.329, -0.593, -0.204, 0.375, 9.22, -0.342, 0.091, -0.88],
      [14.766, -0.234, 0.608, 0.394, 8.31, -0.162, 0.172, 1.51],
      [15.149, 0.612, -0.411, 0.309, 10.43, 0.348, 0.168, 1.36],
      [16.278, 0.456, 0.416, 0.366, 9.881, 0.228, 0.186, -0.95],
      [16.724, -0.375, 0.359, 0.401, 8.473, -0.121, 0.189, 1.34],
      [17.105, 0.451, 0.212, 0.323, 11.43, 0.229, 0.127, -1.22],
      [17.364, -0.241, 0.574, 0.316, 8.74, -0.145, 0.233, 1.35],
      [17.483, 0.337, 0.633, 0.374, 11.46, 0.11, 0.345, 1.12],
      [17.637, 0.258, 0.859, 0.36, 9.12, 0.08, 0.431, -1.3],
      [18.151, -0.549, -0.221, 0.367, 10.8, -0.237, 0.153, 0.81],
      [18.747, 0.815, -0.344, 0.389, 8.12, 0.395, 0.126, -1.18],
      [19.491, -0.439, 0.496, 0.369, 13.56, -0.27, 0.214, 0.847],
      [20.083, 0.511, -0.359, 0.414, 10.54, 0.35, 0.094, 1.32],
      [20.147, 0.626, -0.594, 0.355, 8.26, 0.315, 0.14, -1.06],
      [20.93, -0.762, 0.073, 0.353, 8.16, -0.49, 0.18, 1.253],
      [21.133, 0.65, 0.608, 0.324, 10.23, 0.338, 0.336, -1.17],
    ],
  ],
]

const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(28))

/** Airless fly-through, camera-local metric coordinates. All motion is seekable. */
export function createRocks() {
  const root = new THREE.Group()
  root.name = 'Fracture belt'
  const material = rockMaterial()
  const transform = new THREE.Object3D()
  const batches = belt.map(([segments, wide, tall, deep, passes], id) => {
    const mesh = new THREE.InstancedMesh(sculpt(segments, id, wide, tall, deep), material, passes.length)
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    // Each frame packs only active passages. Bounds from a previous frame are stale.
    mesh.frustumCulled = false
    mesh.visible = false
    mesh.name = 'Regolith ' + id
    root.add(mesh)
    return { mesh, passes, id }
  })

  function update(t: number, _clock: number, aspect: number, variant: number) {
    const active = t > 12.5 && t < 22
    root.visible = active
    if (!active) return
    const ratio = Math.max(0.15, aspect)
    const mirror = variant === 1 ? -1 : 1
    for (const { mesh, passes, id } of batches) {
      let visible = 0
      for (let j = 0; j < passes.length; j++) {
        const [peak, nx, ny, lead, depth, bx, by, spin] = passes[j]
        const seed = id * 2.744 + j * 4.235
        const elapsed = t - peak
        const age = t - Math.max(12.5, peak - (id < 4 ? 3.982 : id === 6 ? 1.69 : 2.55))
        if (age <= 0 || elapsed > lead * 1.68) continue
        const split = id === 1 || id === 2
        // Push the two gate stones back in portrait to preserve the central opening.
        const d0 = Math.max(
          depth,
          (split ? 2.59 : id < 4 ? 1.787 : 2.05) / ratio,
          1.424 / (tanHalfFov * Math.hypot(nx * ratio, ny)),
        )
        const q = -elapsed / lead
        const d = d0 * (1 + q)
        if (d <= -1) continue
        const drift = 0.5 * (q + Math.sqrt(q * q + 0.25)) - 0.25
        const bend = variant === 1 ? 0.061 * Math.sin(seed + elapsed * 1.38) : 0
        let x = mirror * (nx + bx * drift + bend) * ratio * tanHalfFov * d0
        let y = (ny + by * drift - bend * 0.86) * tanHalfFov * d0
        // Guarantee that the centre of the lens always clears the complete mesh.
        const clearance = Math.max(1, 1.118 / Math.hypot(x, y))
        x *= clearance
        y *= clearance
        const radius = (18.4 * lead) / d0
        transform.position.set(x * radius, y * radius, -d * radius)
        transform.rotation.set(
          seed * 0.329 + spin * elapsed,
          seed * 0.791 + spin * elapsed * 0.66,
          seed * 0.18 + spin * elapsed * 0.487,
        )
        transform.scale.setScalar(radius * THREE.MathUtils.smoothstep(age, 0, 0.7))
        transform.updateMatrix()
        mesh.setMatrixAt(visible++, transform.matrix)
      }
      mesh.visible = visible > 0
      mesh.count = visible
      if (visible) mesh.instanceMatrix.needsUpdate = true
    }
  }
  return { root, update }
}

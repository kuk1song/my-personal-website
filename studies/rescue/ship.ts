import * as THREE from 'three'
import { shipyard } from './ship/yard'
import { createExhaust } from './ship/exhaust'
import skin from './ship/plating.webp'
import relief from './ship/plating-n.webp'
import ablator from './ship/ablator.webp'
import tileRelief from './ship/ablator-n.webp'
import registryUrl from './ship/registry.webp'

function materials() {
  const loader = new THREE.TextureLoader()
  function map(url: string) {
    const t = loader.load(url)
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.anisotropy = 4
    return t
  }
  const plating = map(skin),
    detail = map(relief)
  function alloy(color: number, metalness: number, roughness: number, textured = true) {
    return new THREE.MeshStandardMaterial({
      color,
      metalness,
      roughness,
      side: THREE.DoubleSide,
      ...(textured
        ? {
            map: plating,
            normalMap: detail,
            normalScale: new THREE.Vector2(0.59, 0.59),
            roughnessMap: plating,
          }
        : {}),
    })
  }
  const ceramic = alloy(0xc8c6be, 0.38, 0.7)
  const tiles = alloy(0x434a53, 0.29, 0.71, false)
  tiles.map = map(ablator)
  tiles.normalMap = map(tileRelief)
  tiles.normalScale.set(0.66, 0.66)
  const decal = loader.load(registryUrl)
  decal.colorSpace = THREE.SRGBColorSpace
  decal.anisotropy = 8
  const mark = new THREE.MeshStandardMaterial({
    map: decal,
    side: THREE.DoubleSide,
    metalness: 0.23,
    roughness: 0.58,
    alphaTest: 0.3,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  })
  function lit(r: number, g: number, b: number) {
    return new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), side: THREE.DoubleSide })
  }
  return {
    ceramic,
    tiles,
    mark,
    titanium: alloy(0x90979d, 0.68, 0.62),
    silver: alloy(0xbab9af, 0.79, 0.34, false),
    graphite: alloy(0x252b32, 0.61, 0.58, false),
    charcoal: alloy(0x4c5359, 0.69, 0.55),
    glass: alloy(0x365669, 0.65, 0.21, false),
    brass: alloy(0xaa8357, 0.68, 0.54, false),
    copper: alloy(0xd05d28, 0.34, 0.63),
    white: lit(4, 5.3, 6.1),
    amber: lit(6, 1.56, 0.35),
    red: lit(8, 0.15, 0.06),
    hot: lit(3, 8, 17),
    blue: lit(0.14, 1.84, 5.3),
  }
}

/** Twelve-metre rescue launch. Local -Z is forward, +Y is the flight deck. */
export function createShip() {
  const root = new THREE.Group()
  root.name = 'KUKI / 01'
  const finish = materials()
  const { loft, ring, wing, pipe, box, registry, assemble } = shipyard(finish)
  finish.glass.emissive.setRGB(0.005, 0.013, 0.024)
  const sides = [-1, 1]
  const axis = 2.09
  const hub = -0.12

  // The shallow chisel bow and continuous black ceramic keel meet at a recessed seam.
  loft('tiles', 0, [
    [-6, 0.3, 0.085, -0.18],
    [-5.65, 0.63, 0.184, -0.2],
    [-4.42, 0.97, 0.368, -0.205],
    [-2.46, 1.13, 0.575, -0.204],
    [1.14, 1.14, 0.592, -0.206],
    [3.32, 1, 0.49, -0.14],
    [4.28, 0.61, 0.39, -0.08],
  ])
  loft('graphite', 0, [
    [-5.95, 0.36, 0.065, -0.123],
    [-5.39, 0.746, 0.255, -0.063],
    [-3.63, 1.001, 0.482, 0.017],
    [-1.6, 1.16, 0.625, 0.04],
    [2.43, 1.14, 0.58, 0.035],
    [4.08, 0.7, 0.396, 0.063],
  ])
  loft(
    'ceramic',
    0,
    [
      [-5.91, 0.413, 0.041, -0.084],
      [-5.37, 0.746, 0.138, 0.093],
      [-4.42, 0.959, 0.204, 0.188],
      [-3.47, 1.03, 0.236, 0.245],
      [-2.2, 1.137, 0.253, 0.313],
      [-1.78, 1.149, 0.215, 0.366],
    ],
    0.43,
  )
  loft(
    'titanium',
    0,
    [
      [-5.98, 0.33, 0.026, -0.074],
      [-5.87, 0.457, 0.072, -0.079],
    ],
    0.48,
    16,
  )
  loft(
    'copper',
    0,
    [
      [-5.42, 0.738, 0.138, 0.093],
      [-5.295, 0.787, 0.154, 0.105],
    ],
    0.48,
    16,
  )

  // Pressurised bridge. The canopy is divided into small laminated panes.
  loft(
    'graphite',
    0,
    [
      [-5.02, 0.58, 0.032, 0.259],
      [-4.22, 0.786, 0.174, 0.388],
      [-3.39, 0.809, 0.307, 0.495],
      [-2.54, 0.9, 0.312, 0.57],
      [-2.13, 0.8, 0.29, 0.541],
    ],
    0.52,
  )
  loft(
    'glass',
    0,
    [
      [-4.76, 0.592, 0.03, 0.365],
      [-3.99, 0.829, 0.2, 0.509],
      [-3.46, 0.849, 0.245, 0.59],
      [-2.78, 0.85, 0.247, 0.641],
    ],
    0.48,
  )
  loft(
    'ceramic',
    0,
    [
      [-3.54, 0.71, 0.043, 0.804],
      [-2.79, 0.889, 0.113, 0.789],
      [-2.27, 0.964, 0.217, 0.706],
      [-1.64, 0.976, 0.268, 0.606],
    ],
    0.42,
  )
  for (const s of sides) {
    for (const f of [0.12, 0.76]) {
      pipe(
        'titanium',
        [
          [s * 0.573 * f, 0.353, -4.78],
          [s * 0.81 * f, 0.703, -4.01],
          [s * 0.85 * f, 0.847, -3.47],
        ],
        0.022,
      )
    }
    for (let i = 0; i < 3; i++) {
      const z = -3.86 + i * 0.397
      pipe(
        'titanium',
        [
          [s * 0.848, 0.471, z],
          [s * 0.834, 0.692 + i * 0.066, z],
          [s * 0.684, 0.756 + i * 0.058, z],
        ],
        0.023,
      )
    }
    for (let i = 0; i < 3; i++) {
      box('graphite', s * 0.955, 0.327, -2.16 + i * 0.18, 0.209, 0.081, 0.145)
      box(i === 2 ? 'amber' : 'white', s * 1.065, 0.331, -2.16 + i * 0.18, 0.022, 0.028, 0.104)
    }
    box('graphite', s * 0.468, 0.195, -5.338, 0.261, 0.078, 0.164)
    box('white', s * 0.468, 0.198, -5.424, 0.167, 0.031, 0.012)
    box('graphite', s * 0.806, 0.148, -4.73, 0.147, 0.079, 0.404)
    for (let k = 0; k < 4; k++) box('titanium', s * 0.815, 0.185, -4.863 + k * 0.083, 0.138, 0.041, 0.045)
  }

  // Registry pad and external dorsal radiator banks.
  loft(
    'titanium',
    0,
    [
      [-1.99, 1.064, 0.235, 0.46],
      [-1.45, 1.103, 0.294, 0.512],
      [0.739, 1.099, 0.294, 0.512],
      [1.187, 0.914, 0.312, 0.425],
    ],
    0.42,
  )
  loft(
    'ceramic',
    0,
    [
      [-1.495, 1.011, 0.125, 0.706],
      [-1.405, 1.027, 0.149, 0.721],
      [0.497, 1.027, 0.149, 0.721],
      [0.6, 1, 0.134, 0.696],
    ],
    0.36,
  )
  box('ceramic', 0, 0.86, -0.391, 1.824, 0.036, 0.69)
  registry([
    [-0.87, 0.879, -0.166],
    [0.87, 0.879, -0.166],
    [0.87, 0.879, -0.601],
    [-0.87, 0.879, -0.601],
  ])
  box('copper', 0, 0.873, -1.167, 1.74, 0.026, 0.097)
  box('charcoal', 0, 0.68, 1.962, 1.96, 0.205, 2.4)
  for (const s of sides) {
    box('graphite', s * 0.504, 0.807, 1.945, 0.84, 0.106, 2.182)
    for (let j = 0; j < 21; j++)
      box(j % 5 === 0 ? 'titanium' : 'charcoal', s * 0.506, 0.865, 0.946 + j * 0.099, 0.79, 0.086, 0.055)
    box('silver', s * 0.079, 0.83, 1.966, 0.035, 0.114, 2.47)
    box('titanium', s * 0.963, 0.637, 1.984, 0.129, 0.232, 2.52)
    for (let i = 0; i < 5; i++) {
      box('tiles', s * 0.936, 0.195, 3.246 + i * 0.161, 0.172, 0.71, 0.112)
    }
  }
  // Auxiliary docking collar and four attitude thrusters.
  loft(
    'charcoal',
    0,
    [
      [3.013, 0.842, 0.535, 0.132],
      [3.534, 0.89, 0.56, 0.117],
      [4.016, 0.674, 0.501, 0.068],
      [4.269, 0.52, 0.45, 0.026],
    ],
    0.52,
  )
  for (const s of sides)
    for (const y of [-0.167, 0.17]) {
      const x = s * 0.252
      ring(
        'silver',
        x,
        y,
        [
          [4.21, 0.135],
          [4.36, 0.157],
          [4.362, 0.123],
          [4.26, 0.092],
        ],
        20,
      )
      loft(
        'graphite',
        x,
        [
          [4.264, 0.098, 0.098, y],
          [4.278, 0.098, 0.098, y],
        ],
        1,
        16,
      )
    }
  for (const s of sides) {
    // Load-bearing swept shoulder. A narrow exposed bay separates the white hull
    // and the engine armour, with high pressure fuel lines and keyed clamps.
    wing('tiles', s, [
      [0.715, -0.16, -4.44, 3.88, 0.313],
      [1.57, -0.193, -2.61, 4.16, 0.376],
      [2.71, -0.182, -1.094, 4.09, 0.29],
    ])
    wing('ceramic', s, [
      [0.716, 0.029, -4.233, 2.97, 0.23],
      [1.41, 0.054, -2.526, 3.263, 0.29],
      [2.26, 0.038, -1.26, 3.22, 0.241],
    ])
    for (let i = 0; i < 4; i++) {
      const x = s * (1.105 + i * 0.078)
      const y = 0.494 + i * 0.021
      pipe(
        i === 1 ? 'brass' : 'silver',
        [
          [x, y - 0.235, -2.056],
          [x, y, -1.392],
          [x, y, 2.785],
          [x, y - 0.26, 3.44],
        ],
        i === 1 ? 0.037 : 0.026,
      )
    }
    for (let i = 0; i < 9; i++) {
      box('graphite', s * 1.22, 0.462, -1.328 + i * 0.51, 0.46, 0.081, 0.155)
      box(
        i === 1 || i === 7 ? 'copper' : 'titanium',
        s * 1.218,
        0.573,
        -1.319 + i * 0.51,
        0.401,
        0.076,
        0.084,
      )
    }

    // Streamlined nacelles with a ceramic nose, a narrow black equatorial seam,
    // a flat marked access door and a rear service section.
    const x = s * axis
    loft(
      'tiles',
      x,
      [
        [-2.342, 0.203, 0.21, hub],
        [-1.982, 0.475, 0.5, hub],
        [-0.707, 0.777, 0.701, hub],
        [0.31, 0.844, 0.808, hub],
        [2.766, 0.851, 0.809, hub],
        [4.099, 0.749, 0.739, hub],
      ],
      0.58,
    )
    loft(
      'graphite',
      x,
      [
        [-2.43, 0.182, 0.123, hub],
        [-2.149, 0.401, 0.354, hub],
        [-1.67, 0.536, 0.49, hub],
      ],
      0.49,
    )
    loft(
      'titanium',
      x,
      [
        [-2.273, 0.291, 0.266, hub + 0.049],
        [-1.899, 0.529, 0.441, hub + 0.175],
        [-0.665, 0.787, 0.493, hub + 0.278],
        [-0.113, 0.842, 0.488, hub + 0.304],
      ],
      0.506,
    )
    loft(
      'copper',
      x,
      [
        [-0.499, 0.823, 0.51, hub + 0.282],
        [-0.322, 0.844, 0.509, hub + 0.29],
      ],
      0.53,
    )
    loft(
      'titanium',
      x,
      [
        [-0.11, 0.843, 0.753, hub + 0.054],
        [0.146, 0.873, 0.799, hub + 0.05],
      ],
      0.48,
    )
    loft(
      'ceramic',
      x,
      [
        [0.177, 0.852, 0.766, hub + 0.034],
        [0.246, 0.881, 0.808, hub + 0.049],
        [2.615, 0.881, 0.808, hub + 0.049],
        [2.675, 0.858, 0.789, hub + 0.046],
      ],
      0.5,
    )
    box('ceramic', s * 2.961, 0.182, 1.421, 0.049, 0.566, 2.257)
    const X = s * 2.987
    registry([
      [X, -0.046, 1.427 + s * 1.01],
      [X, -0.046, 1.427 - s * 1.01],
      [X, 0.409, 1.427 - s * 1.01],
      [X, 0.409, 1.427 + s * 1.01],
    ])
    // Removable thermal shields above the two access doors.
    box('graphite', x, 0.723, 1.417, 0.695, 0.039, 2.23)
    for (let i = 0; i < 6; i++) {
      const z = 0.507 + i * 0.367
      box(i === 1 ? 'titanium' : 'tiles', x, 0.745, z, 0.653, 0.03, 0.337)
      for (const r of [-1, 1]) box('silver', x + r * 0.276, 0.762, z, 0.024, 0.021, 0.081)
    }
    for (let i = 0; i < 3; i++)
      box(i === 0 ? 'amber' : 'white', x + 0.181 - i * 0.085, 0.766, 0.518, 0.032, 0.02, 0.078)
    for (let i = 0; i < 4; i++) {
      for (const r of [-1, 1]) {
        box('graphite', x + 0.425 * r, 0.704, 0.636 + i * 0.495, 0.188, 0.051, 0.113)
        box('titanium', x + 0.412 * r, 0.734, 0.636 + i * 0.495, 0.165, 0.029, 0.036)
      }
    }
    // Raised maintenance handrails.
    for (const r of [-1, 1]) {
      const ax = x + 0.492 * r
      pipe(
        'silver',
        [
          [ax, 0.661, 0.37],
          [ax, 0.754, 0.47],
          [ax, 0.754, 2.375],
          [ax, 0.659, 2.454],
        ],
        0.023,
      )
    }
    loft(
      'charcoal',
      x,
      [
        [2.719, 0.826, 0.795, hub],
        [3.264, 0.828, 0.785, hub],
        [3.672, 0.778, 0.751, hub],
      ],
      0.7,
    )
    for (let i = 0; i < 3; i++)
      loft(
        'titanium',
        x,
        [
          [2.795 + i * 0.133, 0.854, 0.81, hub],
          [2.852 + i * 0.133, 0.858, 0.817, hub],
        ],
        0.688,
      )
    loft(
      'titanium',
      x,
      [
        [3.254, 0.816, 0.799, hub],
        [3.395, 0.843, 0.824, hub],
        [3.883, 0.812, 0.803, hub],
        [4.016, 0.774, 0.76, hub],
      ],
      0.803,
    )
    loft(
      'copper',
      x,
      [
        [3.646, 0.838, 0.828, hub],
        [3.731, 0.83, 0.819, hub],
      ],
      0.808,
    )
    for (let i = 0; i < 3; i++) {
      box('graphite', x + s * 0.15, 0.684, 3.414 + i * 0.098, 0.34, 0.062, 0.065)
    }

    // Canted outboard stabilisers and reinforced wingtip running lights.
    wing('tiles', s, [
      [2.57, -0.292, -1.258, 4.27, 0.19],
      [3.174, -0.37, 0.697, 4.627, 0.166],
      [3.892, -0.19, 3.416, 4.93, 0.085],
    ])
    wing('titanium', s, [
      [2.649, -0.259, -1.003, 4.17, 0.155],
      [3.187, -0.272, 0.811, 4.509, 0.127],
      [3.918, -0.117, 3.46, 4.846, 0.067],
    ])
    wing('ceramic', s, [
      [3.134, -0.204, 1.418, 4.437, 0.121],
      [3.771, -0.115, 3.323, 4.769, 0.081],
    ])
    wing('copper', s, [
      [3.562, -0.111, 2.726, 4.678, 0.12],
      [3.651, -0.089, 3.019, 4.726, 0.109],
    ])
    wing('charcoal', s, [
      [3.724, -0.127, 3.047, 4.856, 0.144],
      [3.883, 0.107, 3.425, 4.907, 0.121],
      [4.011, 0.751, 4.367, 4.917, 0.055],
    ])
    wing('ceramic', s, [
      [3.836, 0.068, 3.451, 4.746, 0.117],
      [3.982, 0.772, 4.392, 4.879, 0.053],
    ])
    box('graphite', s * 4.011, 0.759, 4.659, 0.115, 0.104, 0.582)
    box(s < 0 ? 'red' : 'white', s * 4.011, 0.771, 4.962, 0.083, 0.061, 0.03)

    // Ring manifold, alternating heat shields, exposed return lines and nested bells.
    ring('graphite', x, hub, [
      [3.89, 0.715],
      [4.17, 0.732],
      [4.86, 0.697],
      [5.29, 0.606],
      [5.79, 0.661],
    ])
    for (let i = 0; i < 6; i++) {
      const z = 4.031 + i * 0.135
      ring(
        i === 2 ? 'brass' : 'titanium',
        x,
        hub,
        [
          [z, 0.724],
          [z + 0.018, 0.763],
          [z + 0.066, 0.76],
          [z + 0.079, 0.711],
        ],
        28,
      )
    }
    for (let j = 0; j < 22; j++) {
      const a = (j * Math.PI) / 11
      const ray = (r: number, z: number): [number, number, number] => [
        x + Math.cos(a) * r,
        hub + Math.sin(a) * r,
        z,
      ]
      const mat = j % 5 === 1 ? 'brass' : j % 2 ? 'silver' : 'charcoal'
      pipe(
        mat,
        [ray(0.728, 3.95), ray(0.796, 4.061), ray(0.801, 4.734), ray(0.673, 4.994)],
        j % 2 ? 0.025 : 0.043,
      )
      pipe('titanium', [ray(0.611, 5.258), ray(0.705, 5.724), ray(0.726, 5.944)], 0.021)
    }
    ring('silver', x, hub, [
      [4.818, 0.711],
      [4.838, 0.752],
      [4.935, 0.752],
      [4.961, 0.678],
    ])
    ring('charcoal', x, hub, [
      [4.953, 0.682],
      [5.118, 0.743],
      [5.23, 0.666],
      [5.295, 0.658],
      [5.341, 0.603],
    ])
    ring('tiles', x, hub, [
      [5.24, 0.606],
      [5.702, 0.702],
      [5.912, 0.713],
      [5.94, 0.681],
      [5.612, 0.57],
    ])
    ring('silver', x, hub, [
      [5.841, 0.717],
      [5.95, 0.731],
      [6, 0.713],
      [6, 0.673],
      [5.964, 0.668],
    ])
    ring('blue', x, hub, [
      [5.983, 0.65],
      [5.919, 0.636],
      [5.65, 0.573],
      [5.48, 0.438],
    ])
    ring('hot', x, hub, [
      [5.488, 0.421],
      [5.411, 0.305],
      [5.355, 0.02],
    ])
    ring('graphite', x, hub, [
      [5.918, 0.669],
      [5.912, 0.657],
      [5.884, 0.631],
    ])
    for (let j = 0; j < 3; j++) {
      const z = 5.58 + j * 0.112,
        r = 0.478 + j * 0.049
      ring(
        'hot',
        x,
        hub,
        [
          [z, r],
          [z + 0.031, r + 0.004],
        ],
        32,
      )
    }
    for (let i = 0; i < 4; i++) {
      box('amber', x + s * 0.81, 0.16, 3.353 + i * 0.12, 0.063, 0.078, 0.064)
    }
  }
  assemble(root)
  const update = createExhaust(root, axis, hub, finish.hot, finish.blue)
  return { root, update }
}

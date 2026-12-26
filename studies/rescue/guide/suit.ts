import * as T from 'three'
import {
  Part,
  Y,
  Z,
  alloy,
  amber,
  brass,
  ceramic,
  grid,
  ice,
  ivory,
  nickel,
  orange,
  seal,
  sole,
  tau,
  webbing,
  type Finish,
  type Vec,
} from './workshop'

/** Padded pressure garment along local -Y. Model the folds, including the occluded
 * troughs and raised seams. The cuff and shoulder gather more than the centre. */
function fabric(
  part: Part,
  origin: Vec,
  length: number,
  radius: Vec,
  f: Finish,
  seed: number,
  large = false,
) {
  const w = large ? 64 : 44,
    h = large ? 52 : 38
  const shade = new Float32Array((w + 1) * (h + 1))
  const [start, end, depth] = radius
  let i = 0
  function section(t: number, a: number, extra: number): Vec {
    const arc = Math.sin(Math.PI * t)
    const s = Math.sin(a),
      c = Math.cos(a)
    const broad = Math.sin(2 * a + seed + t * 9)
    const phase = tau * t * (large ? 9 : 6) + 2.8 * s + 1.4 * broad + seed
    const trough = Math.pow(0.5 + 0.5 * Math.cos(phase), 4)
    const gather = 0.48 + 0.52 * Math.cos(4.6 * t + a) ** 2
    const fold = gather * (0.035 * Math.sin(phase * 2 - 3 * s + 0.7) - 0.116 * trough)
    const seam = Math.pow(Math.abs(Math.cos(a + 0.7 + 0.05 * Math.sin(t * 4))), 95)
    const r = (start + (end - start) * t) * (1 + 0.085 * arc + fold + 0.025 * broad - 0.044 * seam)
    const occlusion = 0.64 + 0.36 * Math.min(1, arc * 4)
    if (!extra) shade[i++] = (0.98 - 0.34 * trough - 0.23 * seam) * occlusion
    return [origin[0] + (r + extra) * s, origin[1] - length * t, origin[2] + (r * depth + extra) * c]
  }
  const geo = grid(w, h, (u, v) => section(1 - v, u * tau, 0), true, large ? 14 : 8)
  geo.setAttribute('shade', new T.BufferAttribute(shade, 1))
  part.add(geo, f)
  for (const a of [-0.7, Math.PI - 0.7]) {
    const path = Array.from({ length: 28 }, (_, j) => {
      const t = j / 27
      return section(t, a - 0.05 * Math.sin(t * 4), 0.002)
    })
    part.line(webbing, path, 0.0031, false, 1)
  }
}

function hose(part: Part, points: Vec[], size: number) {
  const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))
  const frame = curve.computeFrenetFrames(60, false)
  const p = new T.Vector3()
  const geo = grid(
    12,
    120,
    (u, v) => {
      const n = Math.round(v * 60)
      const r = size * (0.91 + 0.09 * Math.cos(v * tau * 60))
      curve.getPointAt(v, p)
      p.addScaledVector(frame.normals[n], r * Math.cos(tau * u))
      p.addScaledVector(frame.binormals[n], r * Math.sin(tau * u))
      return p.toArray()
    },
    true,
  )
  part.add(geo, sole)
}

export function jacket(mat: T.Material) {
  const body = new Part()
  fabric(body, [0, -0.249, 0], 0.54, [0.233, 0.2, 0.79], ivory, 0.37, true)
  body.ball(webbing, [0, -0.319, 0], [0.302, 0.115, 0.196], Z, 32)
  body.ball(ivory, [0, -0.78, 0], [0.221, 0.157, 0.159], Z, 28)
  body.ring(seal, [0, -0.244, -0.012], 0.168, 0.017, Y)
  body.ring(ceramic, [0, -0.26, -0.012], 0.183, 0.014, Y)
  // PLSS, two oxygen tanks and the upper radio.
  body.box(sole, [0, -0.452, -0.21], [0.495, 0.658, 0.171], 0.049)
  body.box(webbing, [0, -0.44, -0.264], [0.498, 0.624, 0.189], 0.046)
  body.box(ceramic, [0, -0.403, -0.312], [0.445, 0.54, 0.116], 0.032)
  for (const s of [-1, 1]) {
    body.box(seal, [s * 0.204, -0.391, -0.343], [0.034, 0.5, 0.067], 0.009)
    body.box(sole, [s * 0.233, -0.212, -0.25], [0.088, 0.184, 0.131], 0.027)
    body.box(ceramic, [s * 0.231, -0.197, -0.244], [0.087, 0.167, 0.132], 0.019)
    body.disc(alloy, [s * 0.214, -0.089, -0.235], 0.022, 0.052, Y)
    body.disc(sole, [s * 0.214, -0.026, -0.235], 0.009, 0.12, Y)
    body.disc(orange, [s * 0.214, 0.031, -0.235], 0.01, 0.021, Y)
    body.box(nickel, [s * 0.138, -0.497, -0.367], [0.03, 0.525, 0.019], 0.005)
    body.box(orange, [s * 0.225, -0.16, -0.174], [0.046, 0.012, 0.007], 0.002)
    // Woven shoulder harness with a pair of steel slip buckles and safety pins.
    const tilt = -s * 0.193
    body.box(sole, [s * 0.186, -0.395, 0.128], [0.065, 0.284, 0.039], 0.017, [0.21, 0, tilt])
    body.box(webbing, [s * 0.19, -0.394, 0.138], [0.055, 0.287, 0.038], 0.014, [0.21, 0, tilt])
    body.box(alloy, [s * 0.199, -0.329, 0.164], [0.07, 0.066, 0.027], 0.006, [0.21, 0, tilt])
    body.box(seal, [s * 0.199, -0.329, 0.18], [0.056, 0.05, 0.011], 0.004, [0.21, 0, tilt])
    body.box(webbing, [s * 0.199, -0.329, 0.185], [0.044, 0.045, 0.009], 0.003, [0.21, 0, tilt])
    body.box(nickel, [s * 0.199, -0.329, 0.196], [0.067, 0.01, 0.009], 0.003, [0.21, 0, tilt])
    body.line(
      sole,
      [
        [s * 0.21, -0.105, -0.188],
        [s * 0.251, -0.204, -0.036],
        [s * 0.243, -0.237, 0.084],
        [s * 0.209, -0.276, 0.14],
      ],
      0.01,
    )
    body.disc(alloy, [s * 0.114, -0.59, 0.169], 0.049, 0.06)
    body.disc(nickel, [s * 0.114, -0.59, 0.202], 0.043, 0.021, Z, 12)
    body.disc(seal, [s * 0.114, -0.59, 0.221], 0.033, 0.025)
    body.ring(s < 0 ? orange : alloy, [s * 0.114, -0.59, 0.234], 0.027, 0.007)
    body.disc(brass, [s * 0.114, -0.59, 0.241], 0.022, 0.029)
    hose(
      body,
      [
        [s * 0.114, -0.59, 0.252],
        [s * 0.134, -0.656, 0.272],
        [s * 0.242, -0.693, 0.182],
        [s * 0.249, -0.641, -0.098],
        [s * 0.216, -0.578, -0.17],
      ],
      0.018,
    )
    body.box(webbing, [s * 0.16, -0.775, 0.114], [0.119, 0.123, 0.062], 0.015, [0, s * 0.27, 0])
    body.box(ivory, [s * 0.16, -0.746, 0.14], [0.119, 0.064, 0.036], 0.01, [0, s * 0.27, 0])
  }
  body.box(sole, [0, -0.323, -0.373], [0.217, 0.186, 0.035], 0.015)
  for (let i = 0; i < 8; i++) body.box(alloy, [0, -0.25 - i * 0.02, -0.397], [0.192, 0.009, 0.017])
  body.box(orange, [0, -0.481, -0.373], [0.195, 0.033, 0.011])
  body.box(ice, [0, -0.536, -0.373], [0.086, 0.008, 0.01])

  // Chest-mounted service unit. Inset dark display with seven small status lamps.
  body.box(seal, [0, -0.404, 0.176], [0.31, 0.204, 0.082], 0.028)
  body.box(ceramic, [0, -0.402, 0.203], [0.29, 0.19, 0.076], 0.021)
  body.box(alloy, [0, -0.391, 0.243], [0.259, 0.127, 0.013], 0.005)
  body.box(seal, [-0.04, -0.388, 0.252], [0.15, 0.095, 0.016], 0.006)
  body.box(sole, [-0.043, -0.383, 0.263], [0.128, 0.061, 0.01], 0.003)
  for (let i = 0; i < 7; i++) {
    body.box(i < 4 ? ice : i === 6 ? amber : alloy, [-0.093 + i * 0.016, -0.427, 0.263], [0.01, 0.004, 0.004])
    body.box(alloy, [-0.126 + i * 0.014, -0.482, 0.24], [0.005, 0.014, 0.006])
  }
  for (const x of [0.064, 0.102]) {
    body.disc(nickel, [x, -0.37, 0.256], 0.016, 0.016, Z, 12)
    body.disc(sole, [x, -0.37, 0.27], 0.012, 0.013, Z, 12)
    body.box(orange, [x, -0.414, 0.26], [0.018, 0.025, 0.02], 0.003)
  }
  for (const x of [-0.13, 0.13])
    for (const y of [-0.32, -0.48]) body.disc(alloy, [x, y, 0.241], 0.004, 0.004, Z, 6)
  body.disc(sole, [0, -0.706, 0], 0.208, 0.066, Y, 36)
  body.box(nickel, [0, -0.707, 0.2], [0.098, 0.072, 0.027], 0.006)
  body.box(seal, [0, -0.707, 0.218], [0.082, 0.054, 0.021], 0.006)
  body.box(orange, [0, -0.707, 0.23], [0.065, 0.02, 0.012], 0.002)
  return body.mesh(mat, 'Portable life support and pressure garment')
}

export function upperArm(mat: T.Material, s: number) {
  const arm = new Part()
  arm.ball(ivory, [s * 0.009, -0.014, 0], [0.116, 0.13, 0.115], Z, 28)
  fabric(arm, [0, -0.047, 0], 0.254, [0.105, 0.082, 0.97], ivory, s)
  arm.disc(webbing, [0, -0.123, 0], 0.116, 0.053, Y, 40)
  arm.disc(orange, [0, -0.12, 0], 0.117, 0.027, Y, 40)
  arm.ring(seal, [0, -0.153, 0], 0.109, 0.006, Y)
  arm.ball(sole, [0, -0.303, 0], [0.087, 0.086, 0.084])
  return arm.mesh(mat, 'Upper arm')
}

export function forearm(mat: T.Material, s: number) {
  const arm = new Part()
  arm.ball(webbing, [0, -0.026, 0], [0.088, 0.091, 0.088])
  fabric(arm, [0, -0.01, 0], 0.265, [0.091, 0.074, 0.99], ivory, 2 + s)
  for (const [y, r, d, f] of [
    [-0.223, 0.089, 0.019, webbing],
    [-0.241, 0.085, 0.023, seal],
    [-0.255, 0.084, 0.014, alloy],
    [-0.268, 0.084, 0.012, nickel],
    [-0.282, 0.08, 0.019, s < 0 ? orange : alloy],
    [-0.295, 0.075, 0.013, seal],
  ] as const)
    arm.disc(f, [0, y, 0], r, d, Y, 36)
  arm.box(nickel, [0.073 * s, -0.271, 0], [0.039, 0.042, 0.053], 0.006)
  arm.box(seal, [0.096 * s, -0.271, 0], [0.012, 0.027, 0.039], 0.005)
  return arm.mesh(mat, 'Forearm and cuff lock')
}

export function leg(mat: T.Material, s: number) {
  const leg = new Part()
  fabric(leg, [0, 0, 0], 0.438, [0.122, 0.096, 0.93], ivory, 1 + s)
  leg.box(webbing, [s * 0.053, -0.219, 0.062], [0.17, 0.23, 0.09], 0.023)
  leg.box(ivory, [s * 0.053, -0.177, 0.095], [0.171, 0.104, 0.045], 0.011)
  leg.disc(orange, [0, -0.385, 0], 0.112, 0.028, Y)
  leg.ball(sole, [0, -0.45, 0], [0.106, 0.102, 0.107])
  fabric(leg, [0, -0.45, 0], 0.339, [0.1, 0.092, 0.97], webbing, s)
  leg.box(ivory, [0, -0.456, 0.08], [0.152, 0.174, 0.071], 0.032)
  leg.disc(alloy, [0, -0.782, 0], 0.096, 0.039, Y)
  leg.box(webbing, [0, -0.851, 0.053], [0.179, 0.191, 0.296], 0.056)
  leg.box(sole, [0, -0.92, 0.053], [0.178, 0.086, 0.302], 0.035)
  for (let i = 0; i < 7; i++) leg.box(seal, [0, -0.962, 0.172 - i * 0.04], [0.151, 0.017, 0.024], 0.004)
  return leg.mesh(mat, 'Leg and pressure boot')
}

import * as T from 'three'
import { Part, Y, Z, alloy, ceramic, ivory, nickel, seal, sole, webbing, type Vec } from './workshop'

function phalanx(mat: T.Material, width: number, length: number, tip: boolean) {
  const part = new Part()
  const r = width
  part.ball(sole, [0, 0, 0], [r * 0.89, r * 0.92, r * 0.92], Z, 12)
  part.box(tip ? sole : ivory, [0, length * 0.51, 0], [2 * r, length + r * 0.89, r * 2.08], r * 0.72)
  part.box(tip ? webbing : ivory, [0, length * 0.47, 0.55 * r], [1.68 * r, length + 0.005, 1.2 * r], r * 0.49)
  part.box(sole, [0, length * 0.57, -0.85 * r], [1.67 * r, length, 0.72 * r], r * 0.34)
  part.ring(webbing, [0, length * 0.125, 0], 0.99 * r, 0.0018, Y, 16)
  if (tip) part.ball(sole, [0, length, 0], [0.94 * r, 0.88 * r, 0.97 * r], Z, 12)
  return part.mesh(mat, 'Glove / finger')
}

export function glove(mat: T.Material) {
  const part = new Part()
  part.ball(webbing, [0, 0.029, 0], [0.065, 0.077, 0.055])
  part.box(ivory, [0, 0.079, 0], [0.142, 0.124, 0.076], 0.03)
  part.box(sole, [0, 0.079, -0.027], [0.132, 0.115, 0.039], 0.017)
  part.ball(sole, [-0.033, 0.061, -0.028], [0.044, 0.052, 0.025])
  part.ring(alloy, [0, 0.006, 0], 0.061, 0.006, Y)
  part.box(webbing, [0, 0.084, 0.033], [0.131, 0.08, 0.019], 0.008)
  part.box(sole, [0, 0.094, 0.044], [0.108, 0.039, 0.008], 0.004)
  part.box(ivory, [0, 0.094, 0.048], [0.096, 0.028, 0.005], 0.002)
  part.box(nickel, [0.035, 0.094, 0.052], [0.019, 0.032, 0.006], 0.002)
  for (const x of [-0.045, -0.015, 0.015, 0.045]) {
    part.line(
      webbing,
      [
        [x, 0.121, 0.037],
        [x, 0.13, 0.033],
        [x, 0.14, 0.026],
      ],
      0.002,
    )
    part.line(
      seal,
      [
        [x * 1.12, 0.051, -0.041],
        [x, 0.082, -0.047],
        [x, 0.121, -0.046],
      ],
      0.0024,
    )
  }
  for (let i = 0; i < 5; i++) {
    part.box(ceramic, [-0.028 + i * 0.012, 0.094, 0.052], [0.007, 0.014, 0.002])
  }
  const palm = part.mesh(mat, 'EVA glove')
  const fingers = [
    { at: [-0.052, 0.129, 0.001], r: 0.018, lengths: [0.044, 0.031, 0.024] },
    { at: [-0.016, 0.137, 0.004], r: 0.018, lengths: [0.048, 0.035, 0.025] },
    { at: [0.019, 0.132, 0.002], r: 0.0175, lengths: [0.044, 0.032, 0.024] },
    { at: [0.051, 0.118, -0.003], r: 0.016, lengths: [0.036, 0.025, 0.023] },
    { at: [-0.054, 0.055, -0.015], r: 0.022, lengths: [0.05, 0.037, 0.026] },
  ].map(({ at, r, lengths }) => {
    const segments = lengths.map((length, i) => phalanx(mat, r * (1 - i * 0.064), length, i === 2))
    palm.add(segments[0])
    segments[0].position.set(...(at as Vec))
    for (let i = 1; i < 3; i++) {
      segments[i - 1].add(segments[i])
      segments[i].position.y = lengths[i - 1]
    }
    return segments
  })
  function bend(curl: number) {
    for (let i = 0; i < 4; i++) {
      const [a, b, c] = fingers[i]
      const f = curl * (0.94 + 0.026 * i)
      a.rotation.set(-0.04 - f * 1.13, 0, (1.6 - i) * (0.152 - 0.13 * f))
      b.rotation.x = -0.11 - f * 1.43
      c.rotation.x = -0.065 - f * 0.94
    }
    const [a, b, c] = fingers[4]
    a.rotation.set(-0.46 - 0.31 * curl, 0.18 + 0.81 * curl, 0.82 - 0.93 * curl, 'YXZ')
    b.rotation.set(-0.26 - 0.6 * curl, 0, -0.17 - 0.61 * curl)
    c.rotation.set(-0.19 - 0.61 * curl, 0, -0.07 - 0.38 * curl)
  }
  return { palm, bend }
}

export function farGlove(mat: T.Material) {
  const part = new Part()
  part.ball(ivory, [0, -0.064, 0], [0.067, 0.095, 0.052])
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.032
    part.box(webbing, [x, -0.15, 0.016], [0.034, 0.112, 0.043], 0.015, [-0.31, 0, 0])
    part.ball(sole, [x, -0.204, 0.043], [0.016, 0.03, 0.021], Z, 12)
  }
  part.ball(webbing, [-0.048, -0.073, 0.046], [0.029, 0.058, 0.033], [0, 0, -0.44])
  return part.mesh(mat, 'EVA glove / far')
}

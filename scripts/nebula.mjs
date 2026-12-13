// Procedural galactic dust, baked once. Run with node scripts/nebula.mjs and cwebp installed.
import { execFileSync } from 'node:child_process'
const w = 1600,
  h = 1000
let seed = 449
const field = Float32Array.from({ length: 65536 }, () => {
  seed = (Math.imul(1664525, seed) + 1013904223) | 0
  return seed / 2147483648
})
const sample = (x, y) => field[(x & 255) + (y & 255) * 256]
const mix = (x, y, f) => x + (y - x) * f
const smooth = (t) => t * t * (3 - 2 * t)
function noise(x, y) {
  const i = Math.floor(x),
    j = Math.floor(y)
  const u = smooth(x - i),
    v = smooth(y - j)
  return mix(mix(sample(i, j), sample(i + 1, j), u), mix(sample(i, j + 1), sample(i + 1, j + 1), u), v)
}
function cloud(x, y) {
  let n = 0
  for (let f = 1; f < 512; f *= 2.06) n += noise(f * x + 8, f * y + 3) / f ** 0.76
  return n
}
const data = Buffer.alloc(w * h * 3)
for (let i = 0; i < w * h; i++) {
  const x = (i % w) / w,
    y = Math.floor(i / w) / h
  const n = cloud(x * 4, y * 3)
  const b = cloud(x * 5 + 0.42 * n, y * 5 - 0.33 * n)
  const d = y + 0.82 * x - 1.08 + 0.08 * b + 0.04 * n
  const glow = Math.exp(-d * d * 13)
  const dust = (1 + b * 0.46 + n * 0.33) * glow
  const core = Math.exp(-d * d * 63) * Math.max(0, 0.52 + b * 0.5)
  const fade = 0.25 + 0.75 * smooth(Math.min(1, x * 1.6))
  const blue = Math.exp(-((x - 0.59) ** 2 + (y - 0.53) ** 2) * 7)
  const edge = Math.exp(-((x - 0.94) ** 2 + (y - 0.36) ** 2) * 13)
  const purple = Math.exp(-((x - 0.46) ** 2 + (y - 0.95) ** 2) * 16)
  data[i * 3] = Math.max(4, 6 + blue * 7 + fade * (dust * 14 + core * 24 + edge * 15 + purple * 19))
  data[i * 3 + 1] = Math.max(6, 9 + blue * 11 + fade * (dust * 14 + core * 16 + edge * 4 + purple * 4))
  data[i * 3 + 2] = Math.max(18, 26 + blue * 25 + fade * (dust * 37 + core * 35 + edge * 26 + purple * 17))
}
execFileSync('cwebp', ['-quiet', '-q', '92', '-o', 'src/assets/nebula.webp', '--', '-'], {
  input: Buffer.concat([Buffer.from('P6\n' + w + ' ' + h + '\n255\n'), data]),
})

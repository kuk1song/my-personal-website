// Tileable noise for the cloud deck, atmospheric bands and rings.
import { execFileSync } from 'node:child_process'
const w = 2048,
  h = 1024
let seed = 146
const lattice = Float32Array.from(
  { length: 65536 },
  () => (seed = (seed * 16807) % 2147483647) / 1073741824 - 1,
)
const fade = (t) => t * t * (3 - 2 * t)
const at = (x, y, n) =>
  lattice[((((x % n) + n) % n) & 255) + 256 * ((((y % (n / 2)) + n / 2) % (n / 2)) & 255)]
function wind(u, v, n) {
  const x = u * n,
    y = v * n,
    i = Math.floor(x),
    j = Math.floor(y)
  const a = fade(x - i),
    b = fade(y - j)
  return (
    (at(i, j, n) * (1 - a) + at(i + 1, j, n) * a) * (1 - b) +
    (at(i, j + 1, n) * (1 - a) + at(i + 1, j + 1, n) * a) * b
  )
}
const data = Buffer.alloc(w * h * 3)
for (let i = 0; i < w * h; i++) {
  const x = (i % w) / w,
    y = Math.floor(i / w) / w
  const dx = wind(x, y, 8) * 0.04 + wind(x, y, 24) * 0.014
  const dy = wind(x, y, 12) * 0.022 + wind(x, y, 28) * 0.012
  let u = x + dx,
    v = y + dy,
    n = 0
  for (let f = 8; f < 2048; f *= 2) {
    const k = wind(u, v, f)
    n += k * (8 / f) ** 0.42
    u += (k * 0.36) / f
    v += (wind(u + 0.3, v + 0.1, f) * 0.36) / f
  }
  const val = Math.max(0, Math.min(255, 123 + 75 * n + 14 * wind(x, y, 1664)))
  data.fill(val, i * 3, i * 3 + 3)
}
execFileSync('cwebp', ['-quiet', '-q', '79', '-o', 'studies/assets/storms.webp', '--', '-'], {
  input: Buffer.concat([Buffer.from('P6\n' + w + ' ' + h + '\n255\n'), data]),
})

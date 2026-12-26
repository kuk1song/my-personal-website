import * as THREE from 'three'

export function randomStream(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

function paint(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d')!)
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 4
  return map
}

// Broad oxide patches, fine machining marks and edge scratches share a repeating, desaturated map.
export function brushedAlloy() {
  const random = randomStream(475)
  const map = paint(512, 512, (ctx) => {
    ctx.fillStyle = '#d4d4d4'
    ctx.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 175; i++) {
      const r = 1 + random() ** 3 * 69
      const x = r + random() * (512 - 2 * r)
      const y = r + random() * (512 - 2 * r)
      const grad = ctx.createRadialGradient(x, y, 0, x, y, r)
      grad.addColorStop(0, random() > 0.6 ? '#ffffff52' : '#100f0e2e')
      grad.addColorStop(1, '#00000000')
      ctx.fillStyle = grad
      ctx.fillRect(x - r, y - r, r * 2, r * 2)
    }
    const pixels = ctx.getImageData(0, 0, 512, 512)
    let noise = 0
    for (let i = 0; i < pixels.data.length; i += 4) {
      if (!(i % 2048)) noise = (random() - 0.5) * 15
      const n = noise + (random() - 0.5) * 43
      for (let c = 0; c < 3; c++) pixels.data[i + c] += n
    }
    ctx.putImageData(pixels, 0, 0)
    for (let i = 0; i < 1700; i++) {
      const x = random() * 512,
        y = random() * 512
      ctx.strokeStyle = random() > 0.35 ? '#fffcf6a0' : '#16141578'
      ctx.lineWidth = random() * 1.4
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x + (random() - 0.5) * 80 * random() ** 5, y + random() ** 5 * 19)
      ctx.stroke()
    }
  })
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  return map
}

export function portGlass() {
  const random = randomStream(1943)
  return paint(1024, 1024, (ctx) => {
    const veil = ctx.createRadialGradient(512, 512, 350, 512, 512, 665)
    veil.addColorStop(0, '#738ea000')
    veil.addColorStop(0.7, '#7896a416')
    veil.addColorStop(1, '#bed6df55')
    ctx.fillStyle = veil
    ctx.fillRect(0, 0, 1024, 1024)
    for (let i = 0; i < 2500; i++) {
      const x = random() * 1024,
        y = random() * 1024
      if (Math.min(x, y, 1024 - x, 1024 - y) > 168 * random()) continue
      ctx.fillStyle = random() > 0.2 ? '#f5fbff41' : '#02060d6c'
      ctx.fillRect(x, y, random() * 2.2, random() * 3)
    }
    // A flaked impact crater in the corner, with branching stress fractures.
    ctx.translate(95, 752)
    const frost = ctx.createRadialGradient(0, 0, 2, 0, 0, 39)
    frost.addColorStop(0, '#f3f5ffa1')
    frost.addColorStop(0.3, '#d6e0e839')
    frost.addColorStop(1, '#c6e7ff00')
    ctx.fillStyle = frost
    ctx.fillRect(-40, -40, 80, 80)
    function fissure(x: number, y: number, angle: number, length: number, width: number) {
      for (let i = 0; i < length; i++) {
        const a = angle + (random() - 0.5) * 0.72
        const reach = 2 + random() * 10
        const u = x + Math.cos(a) * reach,
          v = y + Math.sin(a) * reach
        const w = width * (1 - (0.85 * i) / length)
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(u, v)
        ctx.lineTo(u + w * random(), v + w * random() * 1.7)
        ctx.lineTo(x + w * 1.35, y + w * random())
        ctx.fillStyle = random() > 0.2 ? '#effbffb5' : '#99c4e7a5'
        ctx.fill()
        ctx.lineWidth = w * 0.46
        ctx.strokeStyle = '#0715238c'
        ctx.stroke()
        if (width > 1 && random() < 0.16) fissure(u, v, a + random() * 2 - 1, 6, 0.95)
        angle += (random() - 0.5) * 0.33
        x = u
        y = v
      }
    }
    for (let i = 0; i < 28; i++) fissure(0, 0, i * 2.4, 2 + random() ** 3 * 19, 1 + random() * 1.4)
    fissure(0, 0, -1.32, 54, 2.1)
    fissure(0, 0, 0.44, 38, 1.8)
    for (let i = 0; i < 100; i++) {
      ctx.rotate(random() * 2)
      ctx.fillStyle = '#f0f8ffa3'
      ctx.fillRect(4 + random() ** 3 * 25, 0, 2 + random() * 5, 0.5 + random())
    }
  })
}

export function markings() {
  return paint(512, 512, (ctx) => {
    for (const [i, label] of ['RESCUE   /   07', 'RELEASE', 'O₂    21.3', 'CAUTION'].entries()) {
      ctx.save()
      ctx.translate(0, i * 128)
      ctx.fillStyle = '#f6e5c4'
      ctx.font = 'bold 55px monospace'
      ctx.fillText(label, 24, 84)
      ctx.fillRect(24, 103, 460, 3)
      if (i) {
        ctx.beginPath()
        ctx.moveTo(328, 84)
        ctx.lineTo(360, 28)
        ctx.lineTo(392, 84)
        ctx.fill()
        for (let n = 0; n < 7; n++) ctx.fillRect(406 + n * 12, 31, n % 2 ? 3 : 7, 53)
      }
      ctx.restore()
    }
  })
}

export function halo() {
  return paint(96, 96, (ctx) => {
    const glow = ctx.createRadialGradient(48, 48, 1, 48, 48, 48)
    glow.addColorStop(0, '#fff')
    glow.addColorStop(0.2, '#ffffff7c')
    glow.addColorStop(0.5, '#ffffff24')
    glow.addColorStop(1, '#ffffff00')
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, 96, 96)
  })
}

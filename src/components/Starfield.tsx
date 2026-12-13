import { useEffect, useRef } from 'react'

// Paint a reproducible sky only when its dimensions change. No idle render loop.
export default function Starfield() {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const sky = canvas.current
    const ctx = sky.getContext('2d')
    if (!ctx) return
    const paint = () => {
      const w = sky.clientWidth,
        h = sky.clientHeight
      const scale = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(5000000 / (w * h)))
      sky.width = Math.round(w * scale)
      sky.height = Math.round(h * scale)
      ctx.scale(scale, scale)
      let seed = 41
      const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
      for (let i = 0; i < Math.min(3000, (w * h) / 840); i++) {
        const x = w * random(),
          y = h * random()
        const r = 0.28 + random() ** 5 * 1.21
        ctx.fillStyle = ['#dfe5ff', '#b6c8ff', '#ffffff', '#ffd6ab'][i % 4]
        ctx.globalAlpha = 0.14 + random() * 0.78
        if (r > 1.18) {
          ctx.shadowColor = ctx.fillStyle
          ctx.shadowBlur = 7 * scale
        }
        ctx.beginPath()
        ctx.arc(x, y, r, 0, Math.PI * 2)
        ctx.fill()
        ctx.shadowBlur = 0
      }
    }
    const observer = new ResizeObserver(paint)
    observer.observe(sky)
    return () => observer.disconnect()
  }, [])
  return (
    <div className="sky" aria-hidden="true">
      <canvas ref={canvas} />
    </div>
  )
}

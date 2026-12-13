import { useEffect, useRef, useState } from 'react'
import { BatteryCharging, Bot, Zap } from 'lucide-react'
import LaserBeam from './LaserBeam'

type Point = { x: number; y: number }
const clamp = ({ x, y }: Point) => ({
  x: Math.max(28, Math.min(innerWidth - 28, x)),
  y: Math.max(86, Math.min(innerHeight - 96, y)),
})
const arrows = ['ArrowUp', 'ArrowDown', 'ArrowRight', 'ArrowLeft']

function track(name: string) {
  window.gtag?.('event', name, { event_category: 'pet_interaction' })
}

export default function DigitalPet({ reduced, onClose }: { reduced: boolean; onClose: () => void }) {
  const [point, setPoint] = useState(() => clamp({ x: innerWidth * 0.7, y: innerHeight * 0.47 }))
  const [energy, setEnergy] = useState(100)
  const [laser, setLaser] = useState(false)
  const [dance, setDance] = useState(0)
  const [dragging, setDragging] = useState(false)
  const dock = useRef<HTMLButtonElement>(null)
  const [home, setHome] = useState<Point>()
  const nearby = home && Math.hypot(home.x - point.x, home.y - point.y) < 75
  const charging = nearby && !laser && energy < 100
  const latest = useRef({ energy, laser, onClose })
  latest.current = { energy, laser, onClose }

  function fire() {
    if (latest.current.energy < 6 || latest.current.laser) return
    setLaser(true)
    setEnergy((e) => Math.max(0, e - 6))
    setPoint((p) => clamp({ ...p, y: p.y - 15 }))
  }

  useEffect(() => {
    function layout() {
      const box = dock.current.getBoundingClientRect()
      setHome({ x: box.x + box.width / 2, y: box.bottom + 38 })
      setPoint(clamp)
    }
    layout()
    window.addEventListener('resize', layout)
    return () => window.removeEventListener('resize', layout)
  }, [])

  useEffect(() => {
    if (!laser) return
    const drain = setInterval(() => setEnergy((e) => Math.max(0, e - 1)), 80)
    const stop = setTimeout(() => setLaser(false), 1000)
    return () => {
      clearInterval(drain)
      clearTimeout(stop)
    }
  }, [laser])
  useEffect(() => {
    if (!energy) setLaser(false)
  }, [energy])
  useEffect(() => {
    if (!charging) return
    const timer = setInterval(() => setEnergy((e) => Math.min(100, e + 2)), 100)
    return () => clearInterval(timer)
  }, [charging])
  const wasCharging = useRef(false)
  useEffect(() => {
    if (wasCharging.current && energy === 100 && !reduced) setDance((d) => d + 1)
    wasCharging.current = charging
  }, [charging, energy, reduced])

  useEffect(() => {
    const keys = new Set<string>()
    let frame = 0,
      last = 0
    function step(time: number) {
      const speed = Math.min(20, time - last) * 0.4
      last = time
      const x = Number(keys.has('ArrowRight')) - Number(keys.has('ArrowLeft'))
      const y = Number(keys.has('ArrowDown')) - Number(keys.has('ArrowUp'))
      const distance = speed / (Math.hypot(x, y) || 1)
      setPoint((p) => clamp({ x: p.x + x * distance, y: p.y + y * distance }))
      frame = requestAnimationFrame(step)
    }
    function clear() {
      cancelAnimationFrame(frame)
      frame = 0
      keys.clear()
    }
    function down(e: KeyboardEvent) {
      if (e.key === 'Escape') return latest.current.onClose()
      if (
        e.defaultPrevented ||
        e.ctrlKey ||
        e.altKey ||
        e.metaKey ||
        (e.target as HTMLElement)?.closest('textarea,input,select,[contenteditable]')
      )
        return
      if (arrows.includes(e.key)) {
        e.preventDefault()
        keys.add(e.key)
        if (!frame) frame = requestAnimationFrame(step)
      }
      if (e.code === 'Space' && !(e.target as HTMLElement)?.closest('a,button')) {
        e.preventDefault()
        if (!e.repeat) {
          track('pet_laser_keyboard')
          fire()
        }
      }
    }
    function up(e: KeyboardEvent) {
      keys.delete(e.key)
      if (!keys.size) clear()
    }
    window.addEventListener('blur', clear)
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      clear()
      window.removeEventListener('blur', clear)
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
    }
  }, [])
  const message = laser
    ? 'Zap!'
    : charging
      ? 'Charging…'
      : energy < 10
        ? 'Tap Dock'
        : dance && reduced
          ? 'Yay!'
          : 'Hi!'
  return (
    <aside className="pet" aria-label="Minibot">
      <button
        ref={dock}
        className="dock"
        onClick={() => setPoint(clamp(home))}
        title="Return Minibot to charge"
      >
        <BatteryCharging /> Dock · {energy}%
      </button>
      {laser && <LaserBeam laserBeam={{ x: point.x, startY: point.y, endY: innerHeight }} />}
      <div
        className="minibot"
        style={{ transform: `translate3d(${point.x - 26}px,${point.y - 26}px,0)` }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          setDragging(true)
          track(e.pointerType === 'touch' ? 'pet_touch_start' : 'pet_drag_start')
        }}
        onLostPointerCapture={() => setDragging(false)}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) setPoint(clamp({ x: e.clientX, y: e.clientY }))
        }}
      >
        <div key={dance} className={dance && !dragging ? 'dance dance-' + (dance % 4) : ''}>
          <span>{message}</span>
          <Bot aria-hidden="true" />
        </div>
      </div>
      <div className="pet-actions">
        <span>Drag or use arrow keys</span>
        <button
          onClick={() => {
            track('pet_play_button')
            setDance((d) => d + 1)
          }}
        >
          Play
        </button>
        <button
          onClick={() => {
            track('pet_laser_button')
            fire()
          }}
          disabled={laser || energy < 6}
        >
          <Zap />
          Laser
        </button>
      </div>
    </aside>
  )
}

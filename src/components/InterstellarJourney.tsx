import { useLayoutEffect, useRef, useSyncExternalStore } from 'react'
import { ArrowDown, ArrowUpRight, Github, Linkedin } from 'lucide-react'
import Traveler from './Traveler'
import ship from '@/assets/ship.svg'
import grove from '@/assets/grove.webp'
import smallGrove from '@/assets/grove-sm.webp'
import dusk from '@/assets/dusk.webp'
import smallDusk from '@/assets/dusk-sm.webp'
import port from '@/assets/port.webp'
import smallPort from '@/assets/port-sm.webp'

const planets = [
  {
    src: grove,
    small: smallGrove,
    description: 'Tiny forest world with mountain cottages, turquoise lakes and a waving astronaut',
  },
  {
    src: dusk,
    small: smallDusk,
    description: 'An astronaut waving among glowing crystals and enormous mushrooms',
  },
  { src: port, small: smallPort, description: 'A copper planet covered in observatories and launch towers' },
]

const compact = window.matchMedia('(max-width: 760px)')
function onBreakpoint(change: () => void) {
  compact.addEventListener('change', change)
  return () => compact.removeEventListener('change', change)
}

function World({ index }: { index: number }) {
  const { src, small, description } = planets[index]
  // A detached picture element can cause WebKit to request both sources on mount.
  const mobile = useSyncExternalStore(onBreakpoint, () => compact.matches)
  const image = (
    <img
      className="world-art"
      alt={description}
      src={mobile ? small : src}
      width="1440"
      height="1440"
      {...{ fetchpriority: index === 0 ? 'high' : 'low' }}
      loading={index === 0 ? 'eager' : 'lazy'}
    />
  )
  return (
    <div className="world">
      <div className="approach">
        {index === 2 ? (
          <a href="#projects" aria-label="Land on the project planet">
            <div className="drift">{image}</div>
          </a>
        ) : (
          <div className="drift">
            {image}
            <Traveler />
          </div>
        )}
      </div>
    </div>
  )
}

// Route coordinates are local to the rendered planet boxes, including on short screens
// where the copy increases the height of a section. Cache geometry between resizes.
function useFlight(reduced: boolean) {
  const root = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const scene = root.current
    const worlds = Array.from(scene.querySelectorAll<HTMLElement>('.world'))
    const paths = Array.from(scene.querySelectorAll<SVGPathElement>('.flight path'))
    const rocket = scene.querySelector<HTMLElement>('.rocket')
    const stops = worlds.map((world) => world.parentElement)
    let offsets: number[],
      heights: number[],
      lengths: number[],
      frame = 0,
      stacked = false

    function draw() {
      const y = window.scrollY
      const leg = y < offsets[1] ? 0 : 1
      const step = (i: number) => (y - offsets[i]) / (offsets[i + 1] - offsets[i])
      const progress = reduced ? 0 : Math.min(1, Math.max(0, step(leg)))
      const route = paths[reduced ? 1 : leg + 1]
      const distance = lengths[reduced ? 0 : leg] * progress
      const point = route.getPointAtLength(distance)
      const ahead = route.getPointAtLength(distance + 1)
      const behind = route.getPointAtLength(Math.max(0, distance - 1))
      const angle = Math.atan2(ahead.y - behind.y, ahead.x - behind.x)
      // Bank away from the copy while the ship follows the narrow mobile gutters.
      const scale = stacked ? 1 - 0.34 * Math.sin(progress * Math.PI) : 1
      rocket.style.transform = `translate3d(${point.x}px,${point.y}px,0) translate(-50%,-50%) rotate(${angle}rad) scale(${scale})`
      worlds.forEach((world, i) => {
        const d = reduced ? 0 : Math.max(-1, Math.min(1, (y - offsets[i]) / heights[i]))
        const layer = world.firstElementChild as HTMLElement
        layer.style.opacity = String(Math.min(1, Math.max(0, (0.88 - d) * 3)))
        layer.style.transform = stacked
          ? `translate3d(${d * 13}%,${-d * 13}%,0) scale(${1 + d * 0.26})`
          : `translate3d(${(i === 1 ? -1 : 1) * d * 21}%,${d * 9}%,0) scale(${1 + d * 0.58})`
        world.classList.toggle('passing', Math.abs(y - offsets[i]) < heights[i] * 0.6)
      })
    }
    function measure() {
      const boxes = worlds.map((el) => el.getBoundingClientRect())
      const bounds = scene.getBoundingClientRect()
      const at = (i: number, u: number, v: number) => {
        const box = boxes[i]
        return [box.left - bounds.left + box.width * u, box.top - bounds.top + box.height * v].join(' ')
      }
      const offsetTop = (i: number) => stops[i].offsetTop
      const a = (x: number, y: number) => at(0, x, y)
      const b = (x: number, y: number) => at(1, x, y)
      const c = (x: number, y: number) => at(2, x, y)
      // Loop around the foreground, then bend toward the next close pass.
      paths[0].setAttribute(
        'd',
        `M${a(0.075, 0.76)} C${a(0.35, 0.91)} ${a(1.23, 0.42)} ${a(1.03, 0.22)}
        C${a(0.95, 0.12)} ${a(0.6, 0.15)} ${a(0.42, 0.26)}
        S${a(-0.15, 0.66)} ${a(0.075, 0.76)}`,
      )
      paths[1].setAttribute(
        'd',
        `M${a(0.075, 0.76)} C${a(0.24, 0.91)} ${a(0.42, 1.02)} ${a(0.75, 1.02)}
        C${a(1.02, 1.21)} ${b(-0.29, -0.13)} ${b(0.025, 0.43)}`,
      )
      paths[2].setAttribute(
        'd',
        `M${b(0.025, 0.43)} C${b(0.15, 0.83)} ${b(1.19, 0.47)} ${b(0.95, 0.91)}
        S${c(-0.26, 0.19)} ${c(0.21, 0.6)}`,
      )
      stacked = Math.abs(boxes[0].left - boxes[1].left) < 4
      if (stacked) {
        // Keep the flight in the gutters when the text moves beneath each planet.
        const edge = bounds.width - 12
        const pass = (i: number) => boxes[i].bottom - bounds.top
        paths[1].setAttribute(
          'd',
          `M${a(0.075, 0.76)} C${a(0.32, 1.05)} ${edge} ${pass(0) - 24} ${edge} ${pass(0) + 25}
          L${edge} ${offsetTop(1) - 74} C${edge} ${offsetTop(1) + 48} ${b(-0.04, -0.29)} ${b(0.045, 0.43)}`,
        )
        paths[2].setAttribute(
          'd',
          `M${b(0.045, 0.43)} C${b(0.02, 0.7)} 12 ${pass(1) - 36} 12 ${pass(1) + 26}
          L12 ${offsetTop(2)} Q12 ${pass(2) - boxes[2].width * 0.5} ${c(0.21, 0.6)}`,
        )
      }
      heights = stops.map((el) => el.offsetHeight)
      offsets = stops.map((el) => el.offsetTop)
      lengths = paths.slice(1).map((path) => path.getTotalLength())
      draw()
    }
    function scroll() {
      if (!frame)
        frame = requestAnimationFrame(() => {
          frame = 0
          draw()
        })
    }
    const observer = new ResizeObserver(measure)
    stops.forEach((stop) => observer.observe(stop))
    worlds.forEach((world) => observer.observe(world))
    measure()
    if (!reduced) window.addEventListener('scroll', scroll, { passive: true })
    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', scroll)
      cancelAnimationFrame(frame)
    }
  }, [reduced])
  return root
}

export default function InterstellarJourney({ reduced }: { reduced: boolean }) {
  const root = useFlight(reduced)
  return (
    <div className="journey" ref={root}>
      <svg className="flight" aria-hidden="true">
        <path />
        <path />
        <path />
      </svg>
      <img className="rocket" alt="" src={ship} width="124" height="76" />
      <section id="home" className="stop">
        <div className="distant saturn" aria-hidden="true">
          <i />
        </div>
        <div className="distant moon" aria-hidden="true" />
        <div className="shooting" aria-hidden="true" />
        <div className="sparkles" aria-hidden="true">
          {Array.from({ length: 9 }, (_, i) => (
            <i key={i} />
          ))}
        </div>
        <div className="copy">
          <h1>
            Hey,
            <svg viewBox="0 0 64 58" aria-hidden="true">
              <path d="M8 27 L14 5 M24 36 L48 13 M34 51 L58 46" />
            </svg>
            <br /> Human<span>.</span>
          </h1>
          <p>
            I'm <strong>Kuki Song</strong>, an AI full-stack engineer
            <br className="wide" /> building AI products and agentic workflows.
          </p>
          <div className="actions">
            <a className="primary" href="#about">
              Start journey <ArrowDown />
            </a>
            <a className="secondary" href="#projects">
              View projects <ArrowUpRight />
            </a>
          </div>
        </div>
        <World index={0} />
        <a className="scroll-cue" href="#about">
          <span aria-hidden="true" />
          Scroll to explore
        </a>
      </section>
      <section id="about" className="stop reverse">
        <World index={1} />
        <div className="copy">
          <span className="kicker">About me</span>
          <h2>
            Haokun Song<span>.</span>
          </h2>
          <p>
            You can call me Kuki. I’m an AI full-stack engineer based in Milan. I build tools that help people
            find a lost tab, pick up a coding session or see what an AI agent left unfinished.
          </p>
          <div className="social">
            <a href="https://github.com/kuk1song">
              <Github />
              GitHub
            </a>
            <a href="https://www.linkedin.com/in/haokun-song/">
              <Linkedin />
              LinkedIn
            </a>
          </div>
          <a className="secondary" href="#station">
            Next planet <ArrowDown />
          </a>
        </div>
      </section>
      <section id="station" className="stop">
        <div className="copy">
          <span className="kicker">Destination 03</span>
          <h2>
            Project
            <br /> Planet<span>.</span>
          </h2>
          <a className="primary" href="#projects">
            Explore projects <ArrowDown />
          </a>
        </div>
        <World index={2} />
      </section>
    </div>
  )
}

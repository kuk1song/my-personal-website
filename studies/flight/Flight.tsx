import { useEffect, useState, useRef, type CSSProperties } from 'react'
import { ArrowDown, ArrowUp, ArrowUpRight, ChevronDown, Orbit, Pause, Play, Route } from 'lucide-react'
import Projects from './Projects'
import Visitor from './Visitor'

import { mail, Soundtrack, Contacts } from '../shared'
import { launch } from './renderer'
import './flight.css'

const paths = ['dawn', 'eclipse', 'polar']
const names = ['Dawn', 'Eclipse', 'Aurora']
const posters = import.meta.glob<string>('../assets/pass-*.webp', {
  query: '?url',
  import: 'default',
  eager: true,
})
function backdrop(index: number, path: number) {
  const prefix = '../assets/pass-' + index + (path === 0 ? '' : '-' + paths[path])
  return {
    '--wide-frame': 'url(' + posters[prefix + '.webp'] + ')',
    '--tall-frame': 'url(' + posters[prefix + '-small.webp'] + ')',
  } as CSSProperties
}
const stops = ['Origin', 'About', 'Project planet', 'Selected work']
const ids = ['home', 'about', 'station', 'work']
const preference = matchMedia('(prefers-reduced-motion: reduce)')
export default function Flight() {
  const [path, setPath] = useState(
    Math.max(0, paths.indexOf(new URLSearchParams(location.search).get('route'))),
  )
  function choose(n: number) {
    const url = new URL(location.href)
    url.searchParams.set('route', paths[n])
    history.replaceState(history.state, '', url)
    setPath(n)
  }
  const canvas = useRef<HTMLCanvasElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const [reduced, setReduced] = useState(preference.matches)
  const [active, setActive] = useState(0)
  useEffect(() => {
    // Leave the static, responsive camera stills in place for reduced-motion users.
    if (!reduced) return launch(canvas.current, track.current)
  }, [reduced])
  useEffect(() => {
    function current() {
      const step = track.current.offsetHeight / 3
      setActive(Math.min(3, Math.max(0, Math.floor(scrollY / step + 0.5))))
    }
    const change = () => setReduced(preference.matches)
    const dimensions = new ResizeObserver(current)
    dimensions.observe(track.current)
    preference.addEventListener('change', change)
    window.addEventListener('scroll', current, { passive: true })
    window.addEventListener('resize', current)
    current()
    return () => {
      dimensions.disconnect()
      window.removeEventListener('scroll', current)
      window.removeEventListener('resize', current)
      preference.removeEventListener('change', change)
    }
  }, [])
  return (
    <main data-phase={active} className={'flight' + (reduced ? ' still' : '')}>
      <canvas aria-hidden="true" data-path={path} ref={canvas} />
      <div
        aria-hidden="true"
        className="still-frame"
        data-view={Math.min(2, active)}
        style={backdrop(Math.min(2, active), path)}
      />
      <div className="haze" />
      <nav aria-label="Main">
        <a className="seal" href="#home">
          <Orbit />
          Kuki Song
        </a>
        <a href="#about">About</a>
        <a href="#work">Projects</a>
        <a href={mail} className="link" aria-label="Contact by email">
          Contact <ArrowUpRight />
        </a>
      </nav>
      <div className="waypoints" role="navigation" aria-label="Journey">
        {ids.map((s, i) => (
          <a key={s} href={'#' + s} aria-label={stops[i]} aria-current={active === i ? 'step' : undefined} />
        ))}
      </div>
      <div className="track" ref={track}>
        <section id="home">
          <div className="stage">
            <div className="welcome">
              <h1>Hey, Human.</h1>
              <p>
                I'm Kuki Song <i /> AI full-stack engineer
              </p>
            </div>
            <a className="depart" href="#about">
              Scroll to travel
              <ChevronDown />
            </a>
          </div>
        </section>
        <section id="about">
          <div className="stage">
            <div className="pass">
              <small>01 &nbsp; / &nbsp; About</small>
              <h2>Haokun Song</h2>
              <p>
                Call me Kuki. I’m an AI engineer based in Milan. I build tools that help you find a lost tab,
                switch coding assistants and pick up where you left off.
              </p>
              <Contacts />
              <a className="forward" href="#station">
                Continue flight <ArrowDown />
              </a>
            </div>
          </div>
        </section>
        <Visitor crew={path === 1} />
        <section id="station">
          <div className="stage">
            <a className="landing" aria-label="Land on project planet" href="#work" />
            <div className="pass">
              <small>02 &nbsp; / &nbsp; Arrival</small>
              <h2>Project planet</h2>
              <a className="forward" href="#work">
                Enter projects <ArrowDown />
              </a>
            </div>
          </div>
        </section>
      </div>
      <Projects />
      <label className="path-picker" data-id={'D' + (path + 1)}>
        <Route aria-hidden="true" />
        <span>{names[path]}</span>
        <ChevronDown aria-hidden="true" />
        <select
          aria-label="Flight path"
          value={path}
          onChange={(event) => choose(Number(event.currentTarget.value))}
        >
          {names.map((name, i) => (
            <option key={name} value={i}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <div className="controls">
        <Soundtrack files />
        <button
          aria-label={reduced ? 'Enable motion' : 'Reduce motion'}
          title={reduced ? 'Enable motion' : 'Reduce motion'}
          onClick={() => setReduced(!reduced)}
        >
          {reduced ? <Play /> : <Pause />}
        </button>
      </div>
      <a className="other" href="/studies/">
        All studies <ArrowUpRight />
      </a>
    </main>
  )
}

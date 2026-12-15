import { useEffect, useState, useRef, type CSSProperties } from 'react'
import { ArrowDown, ChevronDown, Maximize, Pause, Play, Check, X } from 'lucide-react'
import Projects from './Projects'
import Visitor from './Visitor'
import Audio from './Audio'
import { Contacts } from '../shared'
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
const preference = matchMedia('(prefers-reduced-motion: reduce)')
const query = new URLSearchParams(location.search)
const views = ['Full interface', 'Titles only', 'Scenery only']

export default function Flight() {
  const [path, setPath] = useState(Math.max(0, paths.indexOf(query.get('route'))))
  const [mode, setMode] = useState(Math.max(0, ['full', 'titles', 'scenery'].indexOf(query.get('mode'))))
  const [open, setOpen] = useState(false)
  const canvas = useRef<HTMLCanvasElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const switcher = useRef<HTMLButtonElement>(null)
  const [reduced, setReduced] = useState(preference.matches)
  const [active, setActive] = useState(0)

  function choose(n: number) {
    const url = new URL(location.href)
    url.searchParams.set('route', paths[n])
    history.replaceState(history.state, '', url)
    setPath(n)
  }
  function display(next: number) {
    setOpen(false)
    setMode(next)
    const url = new URL(location.href)
    url.searchParams.delete('mode')
    if (next) url.searchParams.set('mode', next === 1 ? 'titles' : 'scenery')
    history.replaceState(history.state, '', url)
  }
  useEffect(() => {
    if (!reduced) return launch(canvas.current, track.current)
  }, [reduced])
  useEffect(() => {
    const rail = track.current
    let distance = rail.offsetHeight / 3
    let settle = 0
    function current() {
      const progress = scrollY / distance
      const stop = Math.min(3, Math.max(0, Math.round(progress)))
      setActive(stop)
      const moving = Math.abs(progress - stop) > 0.16 && progress < 2.73
      clearTimeout(settle)
      rail.parentElement.toggleAttribute('data-in-transit', moving)
      if (moving) {
        settle = window.setTimeout(() => rail.parentElement?.removeAttribute('data-in-transit'), 500)
      }
      if (progress >= 2.73 && rail.parentElement.dataset.mode !== '0') display(0)
    }
    const change = () => setReduced(preference.matches)
    const dimensions = new ResizeObserver(() => {
      distance = rail.offsetHeight / 3
      current()
    })
    dimensions.observe(rail)
    preference.addEventListener('change', change)
    window.addEventListener('scroll', current, { passive: true })
    current()
    return () => {
      clearTimeout(settle)
      dimensions.disconnect()
      preference.removeEventListener('change', change)
      window.removeEventListener('scroll', current)
    }
  }, [])
  useEffect(() => {
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || (mode && e.key === 'Tab')) {
        if (open || mode) {
          e.preventDefault()
          display(0)
          requestAnimationFrame(() => switcher.current?.focus({ preventScroll: true }))
        }
      }
    }
    const outside = (e: Event) => {
      if (open && !switcher.current.parentElement.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('keydown', escape)
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    return () => {
      document.removeEventListener('keydown', escape)
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
    }
  }, [mode, open])
  return (
    <main
      data-phase={active}
      data-mode={mode}
      data-route={paths[path]}
      className={'flight' + (reduced ? ' still' : '')}
    >
      <canvas aria-hidden="true" data-path={path} ref={canvas} />
      <div
        aria-hidden="true"
        className="still-frame"
        data-view={Math.min(2, active)}
        style={backdrop(Math.min(2, active), path)}
      />
      <div className="haze" />
      <nav aria-label="Main" className="chrome">
        <a className="seal" href="/studies/" aria-label="All studies" title="All studies">
          <svg viewBox="0 0 42 36" fill="none" stroke="currentColor" aria-hidden="true">
            <circle cx="21" cy="18" r="13.8" />
            <path d="M7.5 16C-12 37 40 22 40 9Q40 6 32 7" />
            <circle cx="13" cy="23.6" r="2" fill="currentColor" stroke="none" />
          </svg>
        </a>
        <a href="#about">About</a>
        <a href="#work">Projects</a>
        <div className="view-switch">
          <button
            ref={switcher}
            aria-label="View options"
            title="View options"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Maximize />}
          </button>
          {open && (
            <div className="view-menu">
              {views.map((view, i) => (
                <button key={view} onClick={() => display(i)}>
                  {view}
                  {mode === i && <Check />}
                </button>
              ))}
              <small>Tap anywhere or press Esc to return.</small>
            </div>
          )}
        </div>
      </nav>
      <div className="track" ref={track}>
        <section id="home">
          <div className="stage">
            <div className="welcome">
              <h1 className="title">
                Hey, <em>Human.</em>
              </h1>
              <p>
                Kuki Song <i /> AI engineer
              </p>
            </div>
            <a className="depart" href="#about" aria-label="Scroll to travel">
              <span>Scroll to travel</span>
              <ChevronDown />
            </a>
          </div>
        </section>
        <section id="about">
          <div className="stage">
            <div className="pass">
              <h2 className="title">
                Haokun <em>Song</em>
              </h2>
              <div className="detail">
                <p>
                  Call me Kuki. I’m an AI engineer in Milan. I build tools that help you find a lost tab,
                  switch coding assistants and pick up where you left off.
                </p>
                <Contacts />
                <a className="forward" href="#station">
                  Continue flight <ArrowDown />
                </a>
              </div>
            </div>
          </div>
        </section>
        <Visitor path={path} passive={mode > 0} />
        <section id="station">
          <div className="stage">
            <a className="landing" aria-label="Land on project planet" href="#work" />
            <div className="pass">
              <h2 className="title">
                Project <em>planet</em>
              </h2>
              <div className="detail">
                <a className="forward" href="#work">
                  Enter projects <ArrowDown />
                </a>
              </div>
            </div>
          </div>
        </section>
      </div>
      <Projects />
      <div className="controls chrome">
        <Audio track={track} />
        <label className="path-picker">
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
        <button
          aria-label={reduced ? 'Enable motion' : 'Reduce motion'}
          title={reduced ? 'Enable motion' : 'Reduce motion'}
          onClick={() => setReduced(!reduced)}
        >
          {reduced ? <Play /> : <Pause />}
        </button>
      </div>
      {mode > 0 && <button className="return-ui" aria-label="Restore interface" onClick={() => display(0)} />}
    </main>
  )
}

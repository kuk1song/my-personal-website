import { useEffect, useState, useRef, type CSSProperties } from 'react'
import {
  Accessibility,
  Orbit,
  Volume2,
  ArrowDown,
  ChevronDown,
  Maximize,
  Pause,
  Play,
  Check,
  X,
} from 'lucide-react'
import Projects from './Projects'
import Visitor from './Visitor'
import Audio from './Audio'
import { Contacts } from '../shared'
import { launch } from './renderer'
import { useCruise } from './cruise'
import windowFrame from './contact/window.webp'
import portraitFrame from './contact/window-portrait.webp'
import tether from './contact/tether.webp'
import aurora from './contact/aurora.webp'
import './flight.css'
import './film.css'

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
const film = query.get('cut') === 'film'
const portrait = matchMedia('(max-aspect-ratio: 799/1000)')
const frames = [windowFrame, tether, aurora]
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
  // WebKit can request the fallback src before React attaches the source
  // element to a picture. Choose one cover before mounting the image.
  const [tall, setTall] = useState(portrait.matches)
  useEffect(() => {
    if (!film) return
    const resize = () => setTall(portrait.matches)
    portrait.addEventListener('change', resize)
    return () => portrait.removeEventListener('change', resize)
  }, [])

  useEffect(() => {
    if (!film || location.hash || scrollY) return
    const shots = { ship: 0.51, rocks: 1.5, orbit: 1 }
    const at = shots[query.get('shot')]
    if (typeof at === 'number') scrollTo({ top: (track.current.offsetHeight * at) / 3, behavior: 'instant' })
  }, [])
  const [ready, setReady] = useState(false)
  const cruise = useCruise(track, ready && !reduced)
  useEffect(() => {
    if (!film) return
    const rail = track.current
    const strike = () => {
      if (!rail.hasAttribute('data-flying') || rail.parentElement.dataset.route !== 'dawn') return
      const pane = rail.parentElement.querySelector<HTMLElement>('.porthole')
      // Tiny flecks lift from the contact point at the two recorded impacts.
      for (let k = 0; k < 36; k++) {
        const fleck = document.createElement('i')
        fleck.className = 'frost'
        pane.appendChild(fleck)
        const a = k * 2.4
        const reach = 2 + ((k * 71) % 21)
        const particle = fleck.animate(
          [
            { transform: 'translate(0,0)', opacity: 0 },
            { opacity: 0.55 + (k % 4) * 0.1, offset: 0.12 },
            {
              transform: 'translate(' + Math.sin(a) * reach + 'vmin,' + Math.cos(a) * reach + 'vmin)',
              opacity: 0,
            },
          ],
          {
            delay: (k % 2 ? 520 : 203) + k * 1.2,
            duration: 670 + (k % 8) * 87,
            easing: 'cubic-bezier(.15,.55,.3,1)',
          },
        )
        particle.onfinish = () => fleck.remove()
      }
      for (const [i, pulse] of pane.querySelectorAll('.echo').entries()) {
        pulse.animate(
          [
            { transform: 'scale(.12)', opacity: 0 },
            { opacity: 0.85, offset: 0.12 },
            { transform: 'scale(1.35)', opacity: 0 },
          ],
          { delay: i ? 520 : 203, duration: 640, easing: 'ease-out' },
        )
      }
    }
    rail.addEventListener('knock', strike)
    return () => rail.removeEventListener('knock', strike)
  }, [])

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
    if (!reduced) return launch(canvas.current, track.current, film ? setReady : undefined)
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
      data-cruise={cruise.playing || undefined}
      data-mode={mode}
      data-route={paths[path]}
      className={'flight' + (film ? ' film' : '') + (reduced ? ' still' : '')}
    >
      <canvas aria-hidden="true" data-path={path} ref={canvas} />
      <div
        aria-hidden="true"
        className="still-frame"
        data-view={Math.min(2, active)}
        style={backdrop(Math.min(2, active), path)}
      />
      {film && (
        <div className="porthole" aria-hidden="true">
          <picture>
            <img
              key={path}
              src={path === 0 && tall ? portraitFrame : frames[path]}
              onLoad={(e) =>
                e.currentTarget.closest<HTMLElement>('.porthole').style.removeProperty('display')
              }
              alt=""
              {...{ fetchpriority: 'high' }}
              onError={(e) => (e.currentTarget.closest<HTMLElement>('.porthole').style.display = 'none')}
            />
          </picture>
          <div className="glint" />
          <div className="echo" />
          <div className="echo" />
        </div>
      )}
      <div className="haze" />
      <nav aria-label="Main" className="chrome">
        <a
          className="seal"
          href={film ? '?view=cinema' : '/studies/'}
          aria-label={film ? 'Compare flights' : 'All studies'}
          title={film ? 'Compare flights' : 'All studies'}
        >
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
            {film && ready && !cruise.playing && !cruise.paused && path === 0 && (
              <button
                type="button"
                className="handshake"
                aria-label="Answer the knock and start flight with sound"
                title="Follow me · Sound on"
                onClick={cruise.start}
              />
            )}
            <div className="welcome">
              {film && (
                <p>
                  Kuki Song <i /> AI engineer
                </p>
              )}
              <h1 className="title">
                Hey, <em>Human.</em>
              </h1>
              {!film && (
                <p>
                  Kuki Song <i /> AI engineer
                </p>
              )}
              {film && (
                <div className="invitation">
                  {ready && !cruise.playing && !cruise.paused ? (
                    <button
                      type="button"
                      className="follow"
                      aria-label="Start flight with sound"
                      onClick={cruise.start}
                    >
                      <span>
                        <Play fill="currentColor" />
                      </span>{' '}
                      Follow me <Volume2 aria-hidden="true" />
                    </button>
                  ) : (
                    !ready && (
                      <a className="follow" href="#about">
                        <span>
                          <ArrowDown />
                        </span>{' '}
                        About me
                      </a>
                    )
                  )}
                </div>
              )}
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
                {film && ready && (
                  <button
                    className="circle-orbit"
                    onClick={() => track.current.dispatchEvent(new Event('orbit'))}
                  >
                    <Orbit /> Orbit planet
                  </button>
                )}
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
                {film && ready && (
                  <button
                    className="circle-orbit"
                    onClick={() => track.current.dispatchEvent(new Event('orbit'))}
                  >
                    <Orbit /> Orbit planet
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>
      </div>
      <Projects />
      {film && ready && (cruise.playing || (active < 3 && cruise.paused)) && (
        <button
          className="transport"
          type="button"
          onClick={cruise.toggle}
          aria-label={cruise.playing ? 'Pause flight' : 'Resume flight'}
        >
          {cruise.playing ? <Pause /> : <Play />} {cruise.playing ? 'Pause' : 'Resume'}
        </button>
      )}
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
          {reduced ? <Play /> : film ? <Accessibility /> : <Pause />}
        </button>
      </div>
      {mode > 0 && <button className="return-ui" aria-label="Restore interface" onClick={() => display(0)} />}
    </main>
  )
}

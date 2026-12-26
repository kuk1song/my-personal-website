import { useEffect, useRef, useState } from 'react'
import {
  ArrowUpRight,
  ArrowDown,
  X,
  Play,
  Pause,
  Volume2,
  VolumeX,
  RotateCcw,
  Accessibility,
} from 'lucide-react'
import { projects } from '@/projects'
import { Contacts } from '../shared'
import { direct } from './director'
import './rescue.css'

const query = new URLSearchParams(location.search)
const preference = matchMedia('(prefers-reduced-motion: reduce)')
const names = ['Flare', 'Umbra']
const chapters = ['Signal', 'Intercept', 'Debris', 'Rings', 'Arrival']
const marks = [0, 8.35, 17.4, 23.5, 38]
const stills = import.meta.glob<string>('./stills/*.webp', { query: '?url', import: 'default', eager: true })
function Mission() {
  return (
    <>
      <h2>Haokun Song</h2>
      <p>
        Call me Kuki. I’m an AI engineer in Milan. I build small tools for the moments when you lose your
        place in a browser, a codebase or a conversation with AI.
      </p>
      <Contacts />
      <p className="r-credit">
        Milky Way adapted from <a href="https://www.eso.org/public/images/eso0932a/">ESO/S. Brunier</a> ·{' '}
        <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>
      </p>
    </>
  )
}
function Work({ index, setIndex }: { index: number; setIndex: (i: number) => void }) {
  const item = projects[index]
  return (
    <>
      <h2>Selected work</h2>
      <div className="r-projects" role="group" aria-label="Select a project">
        {projects.map(({ name }, i) => (
          <button key={i} aria-pressed={i === index} onClick={() => setIndex(i)}>
            {name}
          </button>
        ))}
        <button aria-pressed={index === projects.length} onClick={() => setIndex(projects.length)}>
          Ritasto
        </button>
      </div>
      <div className="r-entry" aria-live="polite">
        {item ? (
          <>
            <small>{item.type}</small>
            <p>{item.description}</p>
            <div className="r-links">
              {[item.preview, ...item.links].map(([label, url]) => (
                <a href={url} key={url}>
                  {label}
                  <ArrowUpRight />
                </a>
              ))}
            </div>
          </>
        ) : (
          <>
            <small>Ritasto · Milano</small>
            <p>
              My home for software and interactive gifts. Step inside the gallery and pick a gift to open.
            </p>
            <div className="r-links">
              <a href="https://ritasto.com/">
                Studio <ArrowUpRight />
              </a>
              <a href="https://preview.ritasto.com/">
                Gift gallery <ArrowUpRight />
              </a>
            </div>
          </>
        )}
      </div>
    </>
  )
}

export default function Rescue() {
  const host = useRef<HTMLElement>(null),
    canvas = useRef<HTMLCanvasElement>(null)
  const director = useRef<ReturnType<typeof direct>>()
  const dialog = useRef<HTMLDialogElement>(null)
  const [panel, setPanel] = useState<'Work' | 'About'>('About')
  const [project, setProject] = useState(0)
  const [reduced, setReduced] = useState(preference.matches)
  const [failed, fail] = useState(false)
  const [silent, soundError] = useState(false)
  const [loaded, ready] = useState(false)
  const [course, setCourse] = useState(Number(query.get('course') === 'umbra'))
  const currentCourse = useRef(course)
  const [status, setStatus] = useState({ playing: false, muted: false, phase: 0 })
  const basic = reduced || failed
  useEffect(() => {
    function change() {
      setReduced(preference.matches)
    }
    preference.addEventListener('change', change)
    return () => preference.removeEventListener('change', change)
  }, [])
  useEffect(() => {
    if (basic) {
      if (location.hash === '#work') document.getElementById('work')?.scrollIntoView()
      return
    }
    let dead = false,
      engine: ReturnType<typeof import('./engine').createScene>
    const surface = canvas.current
    function loss(event: Event) {
      event.preventDefault()
      fail(true)
    }
    surface.addEventListener('webglcontextlost', loss)
    import('./engine')
      .then(async ({ createScene }) => {
        if (dead) return
        engine = createScene(surface)
        await engine.ready
        if (dead) return
        if (surface.getContext('webgl2')?.isContextLost()) {
          fail(true)
          return
        }
        director.current = direct(
          host.current,
          engine,
          (playing, muted, phase) => setStatus({ playing, muted, phase }),
          () => soundError(true),
          (subject) => {
            if (subject === 'studio') setProject(projects.length)
            open(subject === 'bio' ? 'About' : 'Work')
          },
        )
        director.current.switchPath(currentCourse.current)
        ready(true)
      })
      .catch((err) => {
        if (!dead) {
          if (import.meta.env.DEV) console.warn('Flight renderer', err)
          fail(true)
        }
      })
    return () => {
      dead = true
      surface.removeEventListener('webglcontextlost', loss)
      if (director.current) director.current.dispose()
      else engine?.dispose()
      director.current = undefined
      ready(false)
    }
  }, [basic])
  function open(name: 'Work' | 'About') {
    director.current?.pause()
    setPanel(name)
    dialog.current.showModal()
  }
  const playing = status.playing
  const poster = stills['./stills/' + names[course].toLowerCase() + '.webp']
  const phone = stills['./stills/' + names[course].toLowerCase() + '-small.webp']
  const phase = basic ? 0 : status.phase
  const work = <Work index={project} setIndex={setProject} />
  function setQuiet() {
    window.scrollTo({ top: 0, behavior: 'instant' })
    setReduced(!basic)
    soundError(false)
    if (failed) fail(false)
    setStatus({ playing: false, muted: false, phase: 0 })
  }
  return (
    <main
      className={'rescue' + (basic ? ' no-motion' : '')}
      ref={host}
      data-phase={phase}
      data-course={course}
      data-running={playing || undefined}
    >
      <div className="r-screen">
        {poster && (!loaded || basic) && (
          <picture>
            <source media="(orientation:portrait)" srcSet={phone} />
            <img alt="" className="r-plate" src={poster} />
          </picture>
        )}
        {!basic && <canvas ref={canvas} aria-hidden="true" data-rendered={loaded || undefined} />}
        <div className="r-shade" />
        <nav className="r-nav" aria-label="Main">
          <a href="/studies/" aria-label="Design studies" className="r-logo">
            <svg
              width="48"
              height="42"
              viewBox="0 0 52 42"
              stroke="currentColor"
              fill="none"
              aria-hidden="true"
            >
              <circle cx="26" cy="21" r="13" />
              <ellipse cx="26" cy="21" rx="23" ry="5.6" transform="rotate(-27 26 21)" />
              <circle cx="44" cy="10" r="2" fill="currentColor" />
            </svg>
          </a>
          <button onClick={() => open('About')}>About</button>
          <button onClick={() => open('Work')}>
            Work <ArrowUpRight />
          </button>
          <button
            className="r-icon"
            title={basic ? 'Enable motion' : 'Reduce motion'}
            aria-label={basic ? 'Enable motion' : 'Reduce motion'}
            onClick={setQuiet}
          >
            <Accessibility />
          </button>
        </nav>
        <div className="r-intro" data-away={phase !== 0}>
          <div className="r-heading">
            <p>
              AI Engineer <span /> Milan, Italy
            </p>
            <h1>Kuki Song</h1>
          </div>
          {basic ? (
            <a className="r-start" href="#work">
              <ArrowDown /> Discover my work
            </a>
          ) : (
            <button
              className="r-start"
              disabled={!loaded}
              onClick={() => director.current?.start()}
              aria-label={status.muted ? 'Begin silent flight' : 'Begin flight with sound'}
            >
              <span>
                <Play fill="currentColor" />
              </span>
              {loaded ? 'Begin flight' : 'Preparing flight'}
              {!status.muted && loaded && <Volume2 />}
            </button>
          )}
        </div>
        {!basic && phase >= 2 && (
          <section className="r-arrival" id="work">
            {work}
            <button className="r-replay" onClick={() => director.current?.seek(0)}>
              <RotateCcw /> Return to the capsule
            </button>
          </section>
        )}
        {!basic && (
          <div className="r-controls">
            <button
              className="r-sound"
              aria-label={status.muted ? 'Enable sound' : 'Mute sound'}
              aria-pressed={!status.muted}
              onClick={() => director.current?.sound()}
              disabled={!loaded}
            >
              {status.muted ? <VolumeX /> : <Volume2 />}
              <span>{silent ? 'Audio unavailable' : status.muted ? 'Muted' : 'Sound'}</span>
            </button>
            {(phase === 1 || phase === 2) && (
              <button
                className="r-toggle"
                aria-label={playing ? 'Pause flight' : 'Resume flight'}
                onClick={() => director.current?.start()}
              >
                {playing ? <Pause /> : <Play />}
                {playing ? 'Pause' : 'Resume'}
              </button>
            )}
            {phase === 0 && (
              <div className="r-scroll">
                <span>Scroll to fly</span>
                <ArrowDown />
              </div>
            )}
            <label className="r-course">
              {names[course]}
              <span>⌄</span>
              <select
                aria-label="Flight route"
                disabled={!loaded}
                value={course}
                onChange={(e) => {
                  const n = Number(e.currentTarget.value)
                  currentCourse.current = n
                  setCourse(n)
                  director.current?.switchPath(n)
                }}
              >
                {names.map((n, i) => (
                  <option value={i} key={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}
        {!basic && (phase === 1 || phase === 2) && (
          <div className="r-seek" role="group" aria-label="Jump to scene">
            <i />
            {chapters.map((n, i) => (
              <button
                key={n}
                title={n}
                aria-label={n}
                style={{ left: (marks[i] / 38) * 100 + '%' }}
                onClick={() => director.current?.seek(marks[i])}
              />
            ))}
          </div>
        )}
      </div>
      {basic && (
        <div className="r-static">
          <section>
            <Mission />
          </section>
          <section id="work">{work}</section>
        </div>
      )}
      <dialog
        className="r-dialog"
        ref={dialog}
        aria-label={panel}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close()
        }}
      >
        <div>
          <button autoFocus className="r-close" onClick={() => dialog.current.close()} aria-label="Close">
            <X />
          </button>
          {panel === 'About' ? <Mission /> : work}
        </div>
      </dialog>
    </main>
  )
}

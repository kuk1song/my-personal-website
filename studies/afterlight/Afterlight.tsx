import { useEffect, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowUpRight,
  ChevronDown,
  X,
  Play,
  Pause,
  Volume2,
  VolumeX,
  RotateCcw,
  Accessibility,
  Orbit,
  Sun,
  Wind,
} from 'lucide-react'
import { projects } from '@/projects'
import { Contacts } from '../shared'
import { type Edition, type State, voyage, duration, chapter } from './voyage'
import portrait from '../flight/contact/aurora.webp?url'
import './afterlight.css'

const params = new URLSearchParams(location.search)
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const covers = import.meta.glob<string>('./stills/*.webp', { query: '?url', import: 'default', eager: true })
const initial: State = { time: 0, playing: false, muted: false, active: false, failed: false }
const entries = [
  ...projects,
  {
    name: 'Ritasto',
    type: 'Studio & Gift gallery',
    slug: 'ritasto',
    description: 'Software and interactive gifts from Milan. Explore the studio or choose a gift to open.',
    preview: ['Studio', 'https://ritasto.com/'],
    links: [['Gift gallery', 'https://preview.ritasto.com/']],
  },
]

function Works({ replay }: { replay?: () => void }) {
  const [index, set] = useState(0)
  const item = entries[index]
  return (
    <section className="al-works" id="work">
      <h2>
        Selected <em>work</em>
      </h2>
      <div className="al-choices" role="group" aria-label="Projects">
        {entries.map((p, i) => (
          <button key={p.slug} aria-pressed={i === index} onClick={() => set(i)}>
            {p.name}
          </button>
        ))}
      </div>
      <article aria-live="polite" aria-label={item.name} key={item.slug}>
        <p className="al-eyebrow">{item.type}</p>
        <p>{item.description}</p>
        <div className="al-links">
          {[item.preview, ...item.links].map(([label, url]) => (
            <a href={url} key={url}>
              {label}
              <ArrowUpRight />
            </a>
          ))}
        </div>
      </article>
      {replay && (
        <button className="al-replay" aria-label="Replay voyage" onClick={replay}>
          <RotateCcw />
          Replay voyage
        </button>
      )}
    </section>
  )
}

function Bio() {
  return (
    <div className="al-bio">
      <h2>
        Haokun <em>Song</em>
      </h2>
      <p>
        Call me Kuki. I’m an AI engineer based in Milan. I build small tools for finding your place again, in
        a browser, a codebase or a conversation with AI.
      </p>
      <Contacts />
      <small>
        Sky adapted from <a href="https://www.eso.org/public/images/eso0932a/">ESO/S. Brunier</a> ·{' '}
        <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>
        <br />
        Planetary imagery from NASA, LROC and STScI.
      </small>
    </div>
  )
}

export default function Afterlight() {
  const root = useRef<HTMLElement>(null),
    surface = useRef<HTMLCanvasElement>(null)
  const ctrl = useRef<ReturnType<typeof voyage>>()
  const dialog = useRef<HTMLDialogElement>(null)
  const [state, send] = useState(initial)
  const [reduced, setReduced] = useState(motion.matches)
  const [error, setError] = useState(false)
  const [edition, change] = useState<Edition>(params.get('edition') === 'veil' ? 'veil' : 'halo')
  const current = useRef(edition)
  const [ready, setReady] = useState(false)
  const [opened, setOpen] = useState(false)
  const still = reduced || error
  useEffect(() => {
    function handle() {
      send(initial)
      setReduced(motion.matches)
    }
    motion.addEventListener('change', handle)
    return () => motion.removeEventListener('change', handle)
  }, [])
  useEffect(() => {
    if (still) {
      if (location.hash === '#work') document.getElementById('work')?.scrollIntoView()
      return
    }
    const canvas = surface.current
    let gone = false,
      view: ReturnType<typeof import('./renderer').makeRenderer>
    const fail = () => {
      if (!gone) setError(true)
    }
    canvas.addEventListener('webglcontextlost', fail)
    import('./renderer')
      .then(async ({ makeRenderer }) => {
        if (gone) return
        view = makeRenderer(canvas)
        await view.ready
        if (gone) return
        ctrl.current = voyage(root.current, view, current.current, send)
        setReady(true)
      })
      .catch((err) => {
        if (import.meta.env.DEV) console.warn('Afterlight', err)
        fail()
      })
    return () => {
      gone = true
      canvas.removeEventListener('webglcontextlost', fail)
      if (ctrl.current) ctrl.current.dispose()
      else view?.dispose()
      ctrl.current = undefined
      setReady(false)
    }
  }, [still])
  const { playing, muted, active, failed } = state
  const t = still ? 0 : state.time
  const beat = chapter(t)
  const home = beat === 0,
    arrived = beat >= 8
  const scene = beat === 2 ? 1 : beat === 4 ? 2 : beat === 6 ? 3 : 0
  function profile() {
    ctrl.current?.pause()
    setOpen(true)
    dialog.current.showModal()
  }
  function toggleMotion() {
    scrollTo({ top: 0, behavior: 'instant' })
    setReduced(!still)
    setError(false)
    send(initial)
  }
  const showWork = () => {
    if (still) document.getElementById('work')?.scrollIntoView()
    else ctrl.current?.seek(60)
  }
  const replay = () => ctrl.current?.seek(0)
  return (
    <main
      className={
        'afterlight' +
        (still ? ' is-still' : '') +
        (playing ? ' al-running' : '') +
        (arrived ? ' al-end' : '')
      }
      ref={root}
      data-edition={edition}
    >
      <div className="al-screen">
        {(!ready || still) && covers['./stills/' + edition + '.webp'] && (
          <picture>
            <source media="(orientation:portrait)" srcSet={covers['./stills/' + edition + '-phone.webp']} />
            <img className="al-plate" alt="" src={covers['./stills/' + edition + '.webp']} />
          </picture>
        )}
        {!still && <canvas ref={surface} data-rendered={ready || undefined} aria-hidden="true" />}
        <div className="al-light" />
        <nav className="al-head" aria-label="Main">
          <a href="/studies/" aria-label="Design studies" className="al-mark">
            <svg
              viewBox="0 0 52 42"
              width="52"
              height="42"
              stroke="currentColor"
              fill="none"
              aria-hidden="true"
            >
              <circle cx="26" cy="21" r="13" />
              <ellipse cx="26" cy="21" rx="23" ry="5.6" transform="rotate(-27 26 21)" />
              <circle cx="44" cy="10" r="2" fill="currentColor" />
            </svg>
          </a>
          <button onClick={profile}>About</button>
          <button onClick={showWork} disabled={!ready && !still}>
            Work
            <ArrowUpRight />
          </button>
          <button
            className="al-icon"
            title={still ? 'Enable motion' : 'Reduce motion'}
            aria-label={still ? 'Enable motion' : 'Reduce motion'}
            onClick={toggleMotion}
          >
            <Accessibility />
          </button>
        </nav>
        <div className="al-heading">
          <p className="al-eyebrow">
            AI Engineer <span /> Milan, Italy
          </p>
          <h1>
            Kuki <em>Song</em>
          </h1>
        </div>
        {home && !playing && (
          <div className="al-launch">
            {still ? (
              <a href="#work">
                <ArrowDown />
                View selected work
              </a>
            ) : (
              <button aria-label="Begin voyage" disabled={!ready} onClick={() => ctrl.current?.run()}>
                <span>
                  <Play fill="currentColor" />
                </span>
                {ready ? 'Begin voyage' : 'Preparing voyage'}
                {!muted && <Volume2 />}
              </button>
            )}
          </div>
        )}
        {scene > 0 && !still && (
          <div className={'al-invitation al-step-' + scene} key={scene}>
            <button
              aria-pressed={active}
              title="Tap to change the view, or drag horizontally across the sky"
              onClick={() => ctrl.current?.steer()}
            >
              {scene === 1 ? <Wind /> : scene === 2 ? <Sun /> : <Orbit />}
              {active
                ? ['', 'Restore the view', 'Return to shadow', 'Reset the rings'][scene]
                : ['', 'Follow the lights', 'Reveal the sun', 'Tilt the rings'][scene]}
            </button>
          </div>
        )}
        {arrived && <Works replay={replay} />}
        {!still && (
          <div className="al-foot">
            <button
              className="al-audio"
              aria-label={muted ? 'Enable sound' : 'Mute sound'}
              aria-pressed={!muted}
              onClick={() => ctrl.current?.sound()}
              disabled={!ready}
            >
              {muted || failed ? <VolumeX /> : <Volume2 />}
              <span>{failed ? 'Audio unavailable' : muted ? 'Muted' : 'Sound'}</span>
            </button>
            {home && !playing && (
              <div className="al-scroll">
                Scroll to explore <ArrowDown />
              </div>
            )}
            {(!home || playing) && beat < 9 && (
              <button
                className="al-transport"
                aria-label={playing ? 'Pause voyage' : 'Resume voyage'}
                onClick={() => ctrl.current?.run()}
              >
                {playing ? <Pause /> : <Play />}
                {playing ? 'Pause' : 'Resume'}
              </button>
            )}
            <label className="al-edition">
              {edition === 'veil' ? 'Veil' : 'Halo'}
              <ChevronDown />
              <select
                aria-label="Flight edition"
                value={edition}
                disabled={!ready}
                onChange={(e) => {
                  const next = e.currentTarget.value as Edition
                  change(next)
                  current.current = next
                  ctrl.current?.change(next)
                }}
              >
                <option value="halo">Halo</option>
                <option value="veil">Veil</option>
              </select>
            </label>
          </div>
        )}
        {!still && (
          <div className="al-track" data-visible={!home && !arrived}>
            <input
              type="range"
              min="0"
              max={duration}
              step=".05"
              defaultValue="0"
              aria-label="Voyage time in seconds"
              disabled={home || arrived}
              onChange={(e) => ctrl.current?.seek(+e.currentTarget.value)}
            />
          </div>
        )}
      </div>
      {still && (
        <>
          <Bio />
          <Works />
        </>
      )}
      <dialog
        ref={dialog}
        className="al-dialog"
        aria-label="About Kuki"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close()
        }}
        onClose={() => {
          setOpen(false)
          ctrl.current?.wake()
        }}
      >
        <div>
          {opened && <img src={portrait} alt="An astronaut looking toward the aurora" />}
          <button aria-label="Close" className="al-icon" onClick={() => dialog.current.close()}>
            <X />
          </button>
          <Bio />
        </div>
      </dialog>
    </main>
  )
}

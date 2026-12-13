import { useEffect, useState, useRef } from 'react'
import { ArrowDown, ArrowUp, ArrowUpRight, ChevronDown, Orbit, Pause, Play } from 'lucide-react'
import { projects } from '@/projects'
import { mail, Soundtrack, Contacts } from '../shared'
import { launch } from './renderer'
import './flight.css'

const stops = ['Origin', 'About', 'Project planet', 'Selected work']
const ids = ['home', 'about', 'station', 'work']
const preference = matchMedia('(prefers-reduced-motion: reduce)')
export default function Flight() {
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
      setActive(Math.min(3, Math.max(0, Math.round(scrollY / step))))
    }
    const change = () => setReduced(preference.matches)
    preference.addEventListener('change', change)
    window.addEventListener('scroll', current, { passive: true })
    window.addEventListener('resize', current)
    current()
    return () => {
      window.removeEventListener('scroll', current)
      window.removeEventListener('resize', current)
      preference.removeEventListener('change', change)
    }
  }, [])
  return (
    <main className={'flight' + (reduced ? ' still' : '')}>
      <canvas aria-hidden="true" ref={canvas} />
      <div aria-hidden="true" className="still-frame" data-view={Math.min(2, active)} />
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
        </section>
        <section id="about">
          <div className="pass">
            <small>01 &nbsp; / &nbsp; About</small>
            <h2>Haokun Song</h2>
            <p>
              Call me Kuki. I’m based in Milan, building AI products and tools that help people find their way
              back into a piece of work.
            </p>
            <Contacts />
            <a className="forward" href="#station">
              Continue flight <ArrowDown />
            </a>
          </div>
        </section>
        <section id="station">
          <a className="landing" aria-label="Land on project planet" href="#work" />
          <div className="pass">
            <small>02 &nbsp; / &nbsp; Arrival</small>
            <h2>Project planet</h2>
            <a className="forward" href="#work">
              Enter projects <ArrowDown />
            </a>
          </div>
        </section>
      </div>
      <section id="work">
        <small>03 &nbsp; / &nbsp; Archive</small>
        <h2>Selected work</h2>
        {projects.map(({ name, description, type, preview, links }, i) => (
          <article key={name}>
            <small>0{i + 1}</small>
            <div>
              <h3>{name}</h3>
              <span>{type}</span>
            </div>
            <p>{description}</p>
            <div className="destinations">
              {[preview, ...links].map(([text, url]) => (
                <a key={text} href={url}>
                  {text}
                  <ArrowUpRight />
                </a>
              ))}
            </div>
          </article>
        ))}
        <footer>
          <Contacts />
          <a href="#home">
            Back to orbit <ArrowUp />
          </a>
        </footer>
      </section>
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

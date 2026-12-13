import { useEffect, useState } from 'react'
import { ArrowDown, ArrowUpRight, ArrowLeft, ArrowRight, Plus, Minus } from 'lucide-react'
import { projects } from '@/projects'
import { Contacts, mail } from '../shared'
import knot from '../assets/figure-0.webp'
import coil from '../assets/figure-1.webp'
import bloom from '../assets/figure-2.webp'
import './folio.css'

const forms = [knot, coil, bloom]
const titles = ['Continuum', 'Resonance', 'Bloom']
const clock = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Rome',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})

function Asterisk() {
  return (
    <svg viewBox="0 0 60 60" aria-hidden="true">
      {Array.from({ length: 10 }, (_, i) => (
        <path
          key={i}
          d="M30 0V60"
          transform={'rotate(' + i * 18 + ' 30 30)'}
          stroke="currentColor"
          strokeWidth="4"
        />
      ))}
    </svg>
  )
}

export default function Folio() {
  const [time, setTime] = useState(clock.format(new Date()))
  const [figure, setFigure] = useState(0)
  const [entry, setEntry] = useState(0)
  useEffect(() => {
    const tick = setInterval(() => setTime(clock.format(new Date())), 15000)
    return () => clearInterval(tick)
  }, [])
  return (
    <main className="folio" id="home">
      <nav>
        <a href="/studies/" aria-label="All studies" className="monogram">
          <Asterisk /> KS
        </a>
        <span className="stamp">Milan, IT &nbsp; {time}</span>
        <a href="#work">
          Work <sup>{String(projects.length).padStart(2, '0')}</sup>
        </a>
        <a href="#info">Info</a>
        <a href={mail}>
          Get in touch <ArrowUpRight />
        </a>
      </nav>
      <section className="exhibit">
        <div className="signature">
          <h1>
            Kuki
            <br />
            <em>Song</em>
            <span>.</span>
          </h1>
          <p>
            AI full-stack engineer in Milan.
            <br />I make tools for working with AI.
          </p>
        </div>
        <div className="figure" role="group" aria-label="Sculpture series">
          <button
            className="sculpture"
            onClick={() => setFigure((figure + 1) % forms.length)}
            aria-label="Show next sculpture"
          >
            <img key={figure} alt={titles[figure]} src={forms[figure]} width="1400" height="1400" />
          </button>
        </div>
        <div className="edition">
          <a href="#work">
            <ArrowDown />
            Selected work
          </a>
          <div className="figures">
            <span aria-live="polite">
              Fig. 0{figure + 1} &nbsp; / &nbsp; {titles[figure]}
            </span>
            <button
              aria-label="Previous figure"
              onClick={() => setFigure((figure + forms.length - 1) % forms.length)}
            >
              <ArrowLeft />
            </button>
            <button aria-label="Next figure" onClick={() => setFigure((figure + 1) % forms.length)}>
              <ArrowRight />
            </button>
          </div>
        </div>
      </section>
      <section id="work">
        <h2>
          Selected <em>work</em>
        </h2>
        {projects.map(({ name, type, description, links, preview }, i) => (
          <article key={name}>
            <h3>
              <button
                aria-controls={'record' + i}
                aria-expanded={entry === i}
                onClick={() => setEntry(i === entry ? -1 : i)}
              >
                <small>0{i + 1}</small>
                {name}
                <span>{type}</span>
                {entry === i ? <Minus /> : <Plus />}
              </button>
            </h3>
            <div hidden={entry !== i} id={'record' + i}>
              <div className="record">
                <img src={forms[i % forms.length]} loading="lazy" alt="" width="1400" height="1400" />
                <div>
                  <small>{type}</small>
                  <p>{description}</p>
                  <div className="urls">
                    {[preview, ...links].map(([label, href]) => (
                      <a href={href} key={label}>
                        {label}
                        <ArrowUpRight />
                      </a>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </article>
        ))}
      </section>
      <footer id="info">
        <Asterisk />
        <p>
          Haokun Song, also known as Kuki.
          <br />I build AI products and agentic workflows, from the first interaction to the systems behind
          it.
        </p>
        <Contacts />
        <div className="folio-base">
          <a href="/studies/">All studies</a>
          <a href="#home">Back to top ↑</a>
        </div>
      </footer>
    </main>
  )
}

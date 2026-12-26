import { ArrowUp, ArrowUpRight } from 'lucide-react'
import { projects } from '@/projects'
import { Contacts } from '../shared'
import './projects.css'

// Diagrams illustrating each interaction, kept separate from the real project links.
function Diagram({ slug }: { slug: string }) {
  const line = 'url(#' + slug + '-line)'
  return (
    <svg className="diagram" viewBox="0 0 400 205" aria-hidden="true">
      <defs>
        <linearGradient id={slug + '-line'} x1="0" x2="1" y1="0" y2="1">
          <stop stopColor="white" />
          <stop offset=".48" stopColor="currentColor" />
          <stop offset="1" stopColor="currentColor" stopOpacity=".14" />
        </linearGradient>
      </defs>
      <g fill="none" stroke={line}>
        {slug === 'tabs' ? (
          [0, 1, 2].map((i) => (
            <g key={i} className={'tab tab-' + i}>
              <rect x="114" y="46" width="172" height="111" rx="10" fill="#121c28" />
              <path d="M114 69h172" />
              {[128, 136, 144].map((x) => (
                <circle key={x} cx={x} cy={58} r="1.7" fill="currentColor" />
              ))}
              <rect x="129" y="83" width="63" height="58" rx="4" fill="currentColor" opacity=".18" />
              <path d="M206 89h60m-60 12h42m-42 12h52" strokeWidth="3" strokeLinecap="round" />
              <rect x="206" y="128" width="34" height="11" fill="currentColor" rx="5.5" />
            </g>
          ))
        ) : slug === 'vibe' ? (
          <g>
            {Array.from({ length: 13 }, (_, i) => (
              <path
                key={i}
                d={`M60 102 C118 ${12 + i * 4} 170 ${193 - i * 6} 201 102 S277 ${12 + i * 10} 341 102`}
                opacity={0.35 + i * 0.044}
              />
            ))}
            {[60, 341].map((x, i) => (
              <g key={x}>
                <circle cx={x} cy="102" r="32" fill="#111126" />
                <circle cx={x} cy="102" r="23" strokeDasharray="1 3" />
                <path
                  d={i ? 'M334 96l6 6-6 6m9 0h6' : 'M53 102h14m-7-7v14'}
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
              </g>
            ))}
            <path className="pulse" d="M95 102h212" strokeWidth="3" strokeDasharray="8 205" />
          </g>
        ) : (
          <g>
            <path
              d="M58 103H343M104 103C144 103 133 43 171 43H300M153 103C184 103 187 163 226 163H287M242 103C269 103 274 74 300 74H328"
              strokeWidth="1.8"
            />
            {[
              [58, 103],
              [104, 103],
              [171, 43],
              [232, 43],
              [300, 43],
              [204, 103],
              [262, 103],
              [343, 103],
              [226, 163],
              [287, 163],
              [328, 74],
            ].map(([x, y], i) => (
              <g key={i}>
                <circle cx={x} cy={y} r={i === 5 ? 18 : 8} fill="#0b2228" />
                <circle cx={x} cy={y} r={i === 5 ? 8 : 3} fill="currentColor" />
              </g>
            ))}
            <circle className="trace" cx="204" cy="103" r="28" strokeDasharray="3 5" />
          </g>
        )}
      </g>
    </svg>
  )
}

// The same 5 × 7 dot pattern as the mark on ritasto.com.
const ritastoMark = ['11110', '10001', '10001', '11110', '10100', '10010', '10001'].join('')

function Ritasto() {
  return (
    <aside className="ritasto" aria-labelledby="ritasto-title">
      <svg className="ritasto-mark" viewBox="-64 -42 128 84" fill="currentColor" aria-hidden="true">
        <ellipse rx="60" ry="27" transform="rotate(-21)" fill="none" stroke="currentColor" opacity=".22" />
        <circle cx="56" cy="-21.5" r="2.6" fill="var(--glint)" />
        {Array.from(ritastoMark, (dot, i) => (
          <circle
            key={i}
            cx={(i % 5 - 2) * 6}
            cy={(Math.floor(i / 5) - 3) * 6}
            r="2.37"
            opacity={dot === '1' ? 1 : 0.2}
          />
        ))}
      </svg>
      <div>
        <h3 id="ritasto-title">
          <a href="https://ritasto.com/">
            Ritasto <ArrowUpRight />
          </a>
        </h3>
        <p>My home for software and interactive gifts.</p>
      </div>
      <a href="https://preview.ritasto.com/">
        Open the gift gallery <ArrowUpRight />
      </a>
    </aside>
  )
}

export default function Projects() {
  return (
    <section id="work">
      <small>03 &nbsp; / &nbsp; Archive</small>
      <h2>Selected work</h2>
      <div className="exhibits">
        {projects.map(({ name, description, type, slug, preview, links }, i) => (
          <article key={slug} id={'work-' + slug} className={'exhibit-' + slug}>
            <Diagram slug={slug} />
            <div className="project-copy">
              <span>
                0{i + 1} &nbsp; / &nbsp; {type}
              </span>
              <h3>{name}</h3>
              <p>{description}</p>
              <div className="destinations">
                {[preview, ...links].map(([label, url]) => (
                  <a key={label} href={url}>
                    {label}
                    <ArrowUpRight />
                  </a>
                ))}
              </div>
            </div>
          </article>
        ))}
      </div>
      <Ritasto />
      <footer>
        <Contacts />
        <a href="#home">
          Back to orbit <ArrowUp />
        </a>
      </footer>
      <p className="source">
        Milky Way panorama adapted from{' '}
        <a href="https://www.eso.org/public/images/eso0932a/">ESO/S. Brunier</a> ·{' '}
        <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>
      </p>
    </section>
  )
}

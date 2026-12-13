import { ArrowUpRight, ArrowUp, Github, Linkedin, Mail } from 'lucide-react'

import { projects } from '@/projects'

function Cover({ slug }: { slug: string }) {
  return (
    <div className={'cover ' + slug} aria-hidden="true">
      <svg viewBox="0 0 360 200" fill="none" strokeLinecap="round" strokeLinejoin="round">
        {slug === 'tabs' &&
          [0, 1, 2].map((n) => (
            <g key={n} transform={`rotate(${(n - 1) * 15} 180 260)`}>
              <rect
                x="107"
                y="46"
                width="146"
                height="108"
                rx="14"
                fill={['#9b95fd', '#bcb7ff', '#f4f2ff'][n]}
                stroke="#685ae4"
                strokeWidth="2"
              />
              <path d="M108 68H252" stroke="#685ae4" />
              <path d="M120 57H139" stroke="#685ae4" strokeDasharray="1 6" strokeWidth="4" />
              <rect x="119" y="78" width="122" height="64" rx="6" fill="#7562ea" />
              <path
                d="M119 130L155 96L186 117L211 93L241 129V137Q241 142 235 142H125Q119 142 119 136Z"
                fill="#c6bdff"
              />
              <circle cx="181" cy="93" r="8" fill="#ffd08f" />
            </g>
          ))}
        {slug === 'vibe' && (
          <g strokeWidth="8">
            <rect x="60" y="43" width="112" height="114" rx="30" fill="#fc985a" />
            <path d="M95 81L115 100L95 119M124 119H139" stroke="#48223c" />
            <rect x="188" y="43" width="112" height="114" rx="30" fill="#ffecd0" />
            <path d="M230 85L216 100L230 115M258 85L272 100L258 115M247 80L240 120" stroke="#673453" />
            <path
              d="M148 33Q180 6 212 33L196 35M212 167Q180 194 148 167L164 165"
              stroke="#ffe0bf"
              strokeWidth="4"
            />
          </g>
        )}
        {slug === 'tree' && (
          <g stroke="#c4ffe1" strokeWidth="6">
            <path d="M99 48V136Q99 154 117 154H250M99 84Q99 104 119 104H172Q192 104 192 84V72Q192 52 212 52H252M168 104H252" />
            {[
              [99, 48],
              [169, 104],
              [252, 52],
              [252, 104],
              [252, 154],
            ].map(([x, y], i) => (
              <circle
                key={i}
                cx={x}
                cy={y}
                r={i ? 13 : 19}
                fill={i === 3 ? '#165358' : i ? '#62dcb5' : '#ffd098'}
              />
            ))}
          </g>
        )}
      </svg>
    </div>
  )
}

export default function ProductsSection() {
  return (
    <section id="projects" className="projects">
      <div id="products" />
      <span className="kicker">Project planet</span>
      <h2>
        Selected work<span>.</span>
      </h2>
      <div className="cards">
        {projects.map(({ name, type, slug, description, links, preview }) => (
          <article key={slug}>
            <a className="preview" href={preview[1]} aria-label={name + ' · ' + preview[0]}>
              <Cover slug={slug} />
              <span>
                {preview[0]} <ArrowUpRight />
              </span>
            </a>
            <div className="card-copy">
              <small>{type}</small>
              <h3>{name}</h3>
              <p>{description}</p>
              <div>
                {links.map(([label, href]) => (
                  <a key={href} href={href} aria-label={name + ' on ' + label}>
                    {label}
                    <ArrowUpRight />
                  </a>
                ))}
              </div>
            </div>
          </article>
        ))}
      </div>
      <footer>
        <span>© {new Date().getFullYear()} Haokun Song</span>
        <div className="social">
          <a href="mailto:shk741612898@gmail.com">
            <Mail />
            shk741612898@gmail.com
          </a>
          <a href="https://github.com/kuk1song">
            <Github />
            GitHub
          </a>
          <a href="https://www.linkedin.com/in/haokun-song/">
            <Linkedin />
            LinkedIn
          </a>
        </div>
        <a href="#home">
          Back to orbit <ArrowUp />
        </a>
      </footer>
    </section>
  )
}

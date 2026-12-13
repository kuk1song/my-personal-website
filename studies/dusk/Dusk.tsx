import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react'
import { projects } from '@/projects'
import { mail, github, linkedin, Soundtrack } from '../shared'
import './dusk.css'

const views = ['Projects', 'Profile', 'Contact']
const pageFromHash = () => views.findIndex((label) => '#' + label.toLowerCase() === location.hash)

function PixelStar() {
  return (
    <svg viewBox="0 0 11 11" fill="currentColor" aria-hidden="true">
      <path d="M5 0h1v3h1v1h1v1h3v1H8v1H7v1H6v3H5V8H4V7H3V6H0V5h3V4h1V3h1Z" />
    </svg>
  )
}

export default function Dusk() {
  const [selected, setSelected] = useState(0)
  const [index, setIndex] = useState(0)
  const [page, setPage] = useState(pageFromHash)
  const menu = useRef<HTMLElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const item = projects[index]
  useEffect(() => {
    const sync = () => setPage(pageFromHash())
    window.addEventListener('hashchange', sync)
    const keys = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.defaultPrevented) return
      if (page === 0 && ['ArrowRight', 'ArrowLeft'].includes(event.key)) {
        event.preventDefault()
        setIndex((i) => (i + (event.key === 'ArrowRight' ? 1 : -1) + projects.length) % projects.length)
      }
      if (page !== -1) return
      const links = menu.current.querySelectorAll('a')
      if (['ArrowDown', 'ArrowUp'].includes(event.key)) {
        event.preventDefault()
        links[(selected + (event.key === 'ArrowDown' ? 1 : -1) + views.length) % views.length].focus({
          preventScroll: true,
        })
      }
      if (event.key === 'Enter' && document.activeElement === document.body) {
        event.preventDefault()
        links[selected].click()
      }
    }
    window.addEventListener('keydown', keys)
    return () => {
      window.removeEventListener('hashchange', sync)
      window.removeEventListener('keydown', keys)
    }
  }, [selected, page])
  useEffect(() => {
    if (page >= 0) dialog.current.showModal()
    else dialog.current.close()
  }, [page])
  function close() {
    history.replaceState(null, '', location.pathname + location.search)
    setPage(-1)
  }
  return (
    <main className="dusk">
      <div className="glints" aria-hidden="true">
        {Array.from({ length: 8 }, (_, i) => (
          <PixelStar key={i} />
        ))}
      </div>
      <div className="dusk-top">
        <a href="/studies/" className="dusk-back">
          <ArrowLeft />
          All studies
        </a>
        <Soundtrack />
      </div>
      <div className="title-screen">
        <h1>
          Kuki Song
          <PixelStar />
        </h1>
        <p>AI full-stack engineer</p>
        <nav aria-label="Main menu" ref={menu}>
          {views.map((view, i) => (
            <a
              key={view}
              href={'#' + view.toLowerCase()}
              data-chosen={selected === i}
              onPointerEnter={() => setSelected(i)}
              onFocus={() => setSelected(i)}
              onClick={() => setSelected(i)}
            >
              {view}
            </a>
          ))}
        </nav>
      </div>
      <div className="keys">
        <kbd>↑</kbd>
        <kbd>↓</kbd> Move <kbd>Enter</kbd> Select
      </div>
      <dialog
        aria-labelledby="dusk-label"
        ref={dialog}
        onCancel={(e) => {
          e.preventDefault()
          close()
        }}
        onClick={(e) => {
          if (e.target === dialog.current) close()
        }}
      >
        <div className="window">
          <div className="window-bar">
            <h2 id="dusk-label">
              <PixelStar />
              {views[page]}
            </h2>
            <button aria-label="Close" onClick={close}>
              ×
            </button>
          </div>
          {page === 0 && (
            <div className="window-content">
              <div className="switcher">
                <button
                  aria-label="Previous project"
                  onClick={() => setIndex((index - 1 + projects.length) % projects.length)}
                >
                  <ChevronLeft />
                </button>
                <span>
                  0{index + 1} / 0{projects.length}
                </span>
                <button aria-label="Next project" onClick={() => setIndex((index + 1) % projects.length)}>
                  <ChevronRight />
                </button>
              </div>
              <div aria-live="polite">
                <h3>{item.name}</h3>
                <span>{item.type}</span>
                <p>{item.description}</p>
              </div>
              <div className="options">
                {[item.preview, ...item.links].map(([label, url]) => (
                  <a href={url} key={label}>
                    {label}
                    <ArrowUpRight />
                  </a>
                ))}
              </div>
            </div>
          )}
          {page === 1 && (
            <div className="window-content">
              <h3>Haokun Song</h3>
              <span>Milan, Italy</span>
              <p>
                Hey, Human. I’m Kuki, an AI full-stack engineer. I build tools that let you move between
                coding assistants, find an open tab and trace where your last session ended.
              </p>
              <a href="#projects">
                Explore projects <ChevronRight />
              </a>
            </div>
          )}
          {page === 2 && (
            <div className="window-content">
              <h3>Say hello!</h3>
              <div className="options">
                {[
                  [mail, mail.slice(7)],
                  [github, 'GitHub'],
                  [linkedin, 'LinkedIn'],
                ].map(([url, label]) => (
                  <a key={url} href={url}>
                    {label}
                    <ArrowUpRight />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </dialog>
    </main>
  )
}

import { ArrowUpRight, Mail } from 'lucide-react'
import { useState, useEffect } from 'react'

export default function Navigation() {
  const [active, setActive] = useState('home')
  useEffect(() => {
    const sections = Array.from(document.querySelectorAll<HTMLElement>('main section'))
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(entry.target.id)
        }
      },
      { rootMargin: '-40% 0px -59% 0px' },
    )
    sections.forEach((section) => observer.observe(section))
    return () => observer.disconnect()
  }, [])
  return (
    <header>
      <nav aria-label="Main">
        <a href="#home" className="logo" aria-label="Kuki Song home">
          <img alt="" src="/orbit.svg" width="46" height="46" />
          Kuki Song
        </a>
        <div className="links">
          <a href="#home" aria-current={active === 'home' ? 'location' : undefined}>
            Journey
          </a>
          <a href="#about" aria-current={active === 'about' ? 'location' : undefined}>
            About
          </a>
          <a
            href="#projects"
            aria-current={['station', 'projects'].includes(active) ? 'location' : undefined}
          >
            Projects
          </a>
        </div>
        <a className="contact" aria-label="Say hello by email" href="mailto:shk741612898@gmail.com">
          Say hello <ArrowUpRight className="hello-arrow" />
          <Mail className="hello-mail" />
        </a>
      </nav>
    </header>
  )
}

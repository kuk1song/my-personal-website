import { useEffect } from 'react'
import { ArrowLeft } from 'lucide-react'
import Starfield from '@/components/Starfield'

export default function NotFound() {
  useEffect(() => {
    window.gtag?.('event', 'page_not_found', {
      event_category: 'navigation_error',
      event_label: location.pathname,
      page_location: location.href,
      page_path: location.pathname,
      page_referrer: document.referrer || 'direct',
    })
    // The host answers every path with this document, so tell crawlers not to index the miss.
    const robots = document.createElement('meta')
    robots.name = 'robots'
    robots.content = 'noindex'
    document.head.append(robots)
    return () => robots.remove()
  }, [])

  return (
    <div className="portfolio lost">
      <Starfield />
      <main>
        <span className="kicker">Error 404</span>
        <h1>
          Lost in
          <br /> space<span>.</span>
        </h1>
        <p>
          Nothing orbits at <strong>{location.pathname}</strong>
        </p>
        <a className="primary" href="/">
          <ArrowLeft /> Return to home
        </a>
        <a className="secondary" href="mailto:shk741612898@gmail.com">
          shk741612898@gmail.com
        </a>
      </main>
    </div>
  )
}

import { useLayoutEffect, type ComponentType } from 'react'
import { createRoot } from 'react-dom/client'
import './reset.css'

const view = new URLSearchParams(location.search).get('view')
const [title, page] =
  view === 'afterlight'
    ? (['Afterlight', import('./afterlight/Afterlight')] as const)
    : view === 'rescue' ? (['Orbital Rescue', import('./rescue/Rescue')] as const) : view === 'flight'
    ? (['Deep Field', import('./flight/Flight')] as const)
    : view === 'folio'
      ? (['Form Index', import('./folio/Folio')] as const)
      : view === 'dusk'
        ? (['Afterglow', import('./dusk/Dusk')] as const)
        : (['Design studies', import('./Gallery')] as const)

// A fragment can arrive before the async module has mounted its target.
export function Study({ Page }: { Page: ComponentType }) {
  useLayoutEffect(() => {
    if (location.hash)
      document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' })
  }, [])
  return <Page />
}

const container = document.getElementById('studies')
document.title = title + ' — Kuki Song'
page
  .then(({ default: Page }) => {
    createRoot(container).render(<Study Page={Page} />)
  })
  .catch(() => {
    container.innerHTML = '<p>Unable to load this study. <a href="/">Return to Kuki Song</a></p>'
  })

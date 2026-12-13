/**
 * Personal Portfolio Website
 * Copyright (c) 2025 Haokun Song
 * Licensed under MIT License
 *
 * Original design and implementation by Haokun Song
 * https://kuk1song.com
 * https://github.com/kuk1song/my-personal-website
 */

import { useEffect } from 'react'

import Index from './pages/Index'
import NotFound from './pages/NotFound'

const GA_MEASUREMENT_ID = 'G-TP1SLX5WWJ'

// Define the global gtag function type
declare global {
  interface Window {
    gtag: (...args: unknown[]) => void
    dataLayer: unknown[]
  }
}

const live = import.meta.env.PROD && ['kuk1song.com', 'www.kuk1song.com'].includes(location.hostname)
if (live) {
  // Queue commands before the first render so early events are kept until the library loads.
  window.dataLayer = window.dataLayer || []
  window.gtag = function () {
    // gtag expects the arguments object, including its array-like shape.
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer.push(arguments)
  }
  window.gtag('js', new Date())
  window.gtag('config', GA_MEASUREMENT_ID, {
    page_title: document.title,
    page_location: location.href,
    anonymize_ip: true,
    send_page_view: true,
  })
}

const App = () => {
  useEffect(() => {
    if (!live) return
    const load = () => {
      const script = document.createElement('script')
      script.async = true
      script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`
      document.head.appendChild(script)
    }
    // Keep the analytics download out of the critical path.
    if (document.readyState === 'complete') load()
    else window.addEventListener('load', load, { once: true })
    return () => window.removeEventListener('load', load)
  }, [])

  return location.pathname === '/' ? <Index /> : <NotFound />
}

export default App

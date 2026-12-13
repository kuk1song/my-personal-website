import { Suspense, lazy, useEffect, useState } from 'react'
import { Bot, Pause, Play, X } from 'lucide-react'
import InterstellarJourney from '@/components/InterstellarJourney'
import Navigation from '@/components/Navigation'
import ProductsSection from '@/components/ProductsSection'
import Starfield from '@/components/Starfield'
import Sound from '@/components/Sound'

const DigitalPet = lazy(() => import('@/components/DigitalPet'))
const preference = matchMedia('(prefers-reduced-motion: reduce)')

export default function Index() {
  const [reduced, setReduced] = useState(preference.matches)
  const [pet, setPet] = useState(false)
  useEffect(() => {
    const change = () => setReduced(preference.matches)
    preference.addEventListener('change', change)
    const target = document.getElementById(location.hash.slice(1))
    target?.scrollIntoView({ behavior: 'instant' })
    return () => preference.removeEventListener('change', change)
  }, [])
  return (
    <div className={reduced ? 'portfolio calm' : 'portfolio'}>
      <Starfield />
      <a className="skip" href="#projects">
        Skip to projects
      </a>
      <Navigation />
      <main>
        <InterstellarJourney reduced={reduced} />
        <ProductsSection />
      </main>
      <div className="settings">
        <Sound />
        <button
          type="button"
          title={reduced ? 'Enable motion' : 'Pause motion'}
          aria-label={reduced ? 'Enable motion' : 'Pause motion'}
          onClick={() => setReduced(!reduced)}
        >
          {reduced ? <Play /> : <Pause />}
        </button>
      </div>
      <button
        type="button"
        className="pet-toggle"
        aria-label={pet ? 'Hide pet' : 'Show pet'}
        aria-expanded={pet}
        title={pet ? 'Hide pet' : 'Show pet'}
        onClick={() => setPet(!pet)}
      >
        {pet ? <X /> : <Bot />}
      </button>
      {pet && (
        <Suspense fallback={null}>
          <DigitalPet reduced={reduced} onClose={() => setPet(false)} />
        </Suspense>
      )}
    </div>
  )
}

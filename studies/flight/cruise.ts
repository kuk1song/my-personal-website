import { useEffect, useState, type RefObject } from 'react'

// Position is measured in chapters, independently of screen size and frame rate.
// A half-cosine gives zero velocity at the reading stops. Seek back into the
// same curve when resuming from the scroll position chosen by the visitor.
const legs = [
  { start: 1.05, duration: 9 },
  { start: 14.55, duration: 10 },
  { start: 27, duration: 7.5 },
]
function seek(t: number) {
  if (t <= 0) return 0
  const i = Math.min(2, Math.floor(t))
  const { start, duration } = legs[i]
  return start + (duration * Math.acos(1 - 2 * Math.min(t - i, 1))) / Math.PI
}

export function progress(sec: number) {
  for (const [i, leg] of legs.entries()) {
    if (sec < leg.start) return i
    if (sec < leg.start + leg.duration)
      return i + (1 - Math.cos((Math.PI * (sec - leg.start)) / leg.duration)) / 2
  }
  return 3
}

export function useCruise(track: RefObject<HTMLElement>, ready: boolean) {
  const [state, set] = useState<'idle' | 'playing' | 'paused'>('idle')
  const playing = ready && state === 'playing'
  useEffect(() => {
    if (!ready) {
      set('idle')
      return
    }
    if (!playing) return
    const rail = track.current
    let distance = rail.offsetHeight / 3
    let elapsed = seek(scrollY / distance)
    let last = performance.now()
    const size = new ResizeObserver(() => {
      distance = rail.offsetHeight / 3
    })
    size.observe(rail)
    const controller = new AbortController()
    const { signal } = controller
    let id = 0
    const halt = () => {
      cancelAnimationFrame(id)
      set('paused')
    }
    function advance(now: number) {
      elapsed += Math.max(0, Math.min(90, now - last)) / 1000
      last = now
      const t = progress(elapsed)
      scrollTo({ top: t * distance, behavior: 'instant' })
      if (t < 3) id = requestAnimationFrame(advance)
      else set('idle')
    }
    window.addEventListener('wheel', halt, { passive: true, signal })
    window.addEventListener('touchmove', halt, { passive: true, signal })
    window.addEventListener('hashchange', halt, { signal })
    document.addEventListener('visibilitychange', halt, { signal })
    window.addEventListener(
      'keydown',
      (e) => {
        if (
          [
            'Tab',
            'Escape',
            'PageUp',
            'PageDown',
            'Home',
            'End',
            'ArrowDown',
            'ArrowUp',
            'ArrowLeft',
            'ArrowRight',
            ' ',
          ].includes(e.key)
        )
          halt()
      },
      { signal },
    )
    // Leave the transport and sound controls usable during the shot.
    window.addEventListener(
      'pointerdown',
      (e) => {
        if (!(e.target as Element).closest('.controls, .transport')) halt()
      },
      { signal },
    )
    id = requestAnimationFrame(advance)
    return () => {
      controller.abort()
      cancelAnimationFrame(id)
      size.disconnect()
    }
  }, [ready, playing, track])
  return {
    playing,
    paused: ready && state === 'paused',
    start() {
      if (!ready) return
      track.current.dispatchEvent(new Event('takeoff'))
      set('playing')
    },
    toggle() {
      set(playing ? 'paused' : 'playing')
    },
  }
}

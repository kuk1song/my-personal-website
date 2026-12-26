// The vertical axis always belongs to native scrolling. Horizontal movement
// rotates the camera around the current stop, without a one-revolution limit.
export function orbit(rail: HTMLElement, wake: () => void) {
  const events = new AbortController()
  const { signal } = events
  let id = -1
  let x = 0
  let target = 0
  let angle = 0
  rail.addEventListener(
    'pointerdown',
    (e) => {
      if (!e.isPrimary || e.button !== 0 || !rail.hasAttribute('data-orbit')) return
      if ((e.target as Element).closest('button,a:not(.landing),.pass')) return
      if (e.pointerType === 'mouse') e.preventDefault()
      id = e.pointerId
      x = e.clientX
    },
    { signal },
  )
  window.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerId !== id) return
      const dx = e.clientX - x
      if (!rail.hasPointerCapture(id)) {
        if (Math.abs(dx) < 5) return
        rail.setPointerCapture(id)
      }
      target += (dx * 4.5) / innerWidth
      x = e.clientX
      wake()
    },
    { signal },
  )
  const end = (e: PointerEvent) => {
    if (e.pointerId === id) id = -1
  }
  window.addEventListener('pointerup', end, { signal })
  window.addEventListener('pointercancel', end, { signal })
  rail.addEventListener(
    'orbit',
    () => {
      target += Math.PI * 2
      wake()
    },
    { signal },
  )
  return {
    move(dt: number, t: number) {
      const stop = Math.round(t)
      const active = (stop === 1 || stop === 2) && Math.abs(t - stop) < 0.14
      if (active !== rail.hasAttribute('data-orbit')) rail.toggleAttribute('data-orbit', active)
      const remaining = target - angle
      angle += Math.sign(remaining) * Math.min(0.0016 * dt, Math.abs(remaining) * (1 - Math.exp(-dt / 105)))
      if (Math.abs(remaining) > 0.0005) wake()
      // Fade just the residual heading. Never unwind full turns as we leave.
      if (!active && Math.abs(remaining) < 0.001) {
        const turns = Math.round(angle / (2 * Math.PI)) * 2 * Math.PI
        angle -= turns
        target -= turns
      }
      const weight = Math.max(0, Math.min(1, (t - 0.38) / 0.46, (2.75 - t) / 0.6))
      return angle * weight * weight * (3 - 2 * weight)
    },
    clear() {
      events.abort()
      delete rail.dataset.orbit
    },
  }
}

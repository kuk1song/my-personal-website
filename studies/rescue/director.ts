import { soundtrack } from './sound'
import type { createScene } from './engine'

export const duration = 38
const clamp = (x: number) => Math.max(0, Math.min(1, x))
export function direct(
  root: HTMLElement,
  engine: ReturnType<typeof createScene>,
  notify: (rolling: boolean, muted: boolean, phase: number) => void,
  fault: () => void,
  visit: (subject: 'bio' | 'studio') => void,
) {
  const controller = new AbortController()
  const { signal } = controller
  const events = { signal, passive: true }
  const query = new URLSearchParams(location.search)
  let course = Number(query.get('course') === 'umbra')
  let step = 1,
    t = 0,
    last = 0,
    clock = 0,
    play = false,
    muted = false,
    previous = -1,
    phase = -1,
    frame = 0,
    timer = 0
  let audio: ReturnType<typeof soundtrack>
  let pin = 0,
    base = 0
  let x = 0,
    y = 0,
    ax = 0,
    ay = 0,
    steer = 0,
    lean = 0,
    drag: number | null = null
  const canvas = root.querySelector('canvas')
  let width = 0,
    height = 0
  let click = false,
    downX = 0,
    downY = 0
  let slow = 0,
    quality = 1,
    idle = 0
  const stage = () => (t < 0.16 ? 0 : t < 31.6 ? 1 : t < duration - 0.04 ? 2 : 3)
  function status() {
    const p = stage()
    const change = p !== phase
    if (change) phase = p
    notify(play, muted, p)
  }
  function wake() {
    clearTimeout(timer)
    if (!frame && !signal.aborted && !document.hidden) frame = requestAnimationFrame(draw)
  }
  function interaction() {
    root.classList.remove('quiet')
    clearTimeout(idle)
    if (play)
      idle = window.setTimeout(() => {
        if (play) root.classList.add('quiet')
      }, 2300)
  }
  function pause() {
    if (!play) return
    play = false
    audio?.stop()
    interaction()
    status()
    wake()
  }
  function seek(sec: number) {
    pause()
    t = clamp(sec / duration) * duration
    previous = -1
    scrollTo({ top: t * step, behavior: 'instant' })
    status()
    wake()
  }
  function start() {
    if (play) return pause()
    if (t >= duration - 0.04) seek(0)
    play = true
    pin = performance.now()
    base = t
    if (!muted) syncSound()
    status()
    interaction()
    wake()
  }
  function syncSound() {
    try {
      audio ??= soundtrack()
      audio.mute(false)
      audio.play(t, course, () => {
        if (!signal.aborted && play) fault()
      })
    } catch {
      fault()
    }
  }
  function sound() {
    muted = !muted
    if (!muted && play) syncSound()
    else if (muted) audio?.mute(true)
    interaction()
    status()
  }
  function draw(now: number) {
    frame = 0
    if (signal.aborted || document.hidden) return
    // A viewport rotation can clamp scrollY before the observer runs.
    // Restore the playhead before reading a manual scroll in the new viewport.
    if (width !== innerWidth || height !== innerHeight) resize()
    const dt = last ? Math.min(120, Math.max(1, now - last)) : 16
    last = now
    clock += dt * 0.001
    const was = t
    if (play) {
      const beat = muted ? null : audio?.time()
      const wall = base + Math.max(0, now - pin) * 0.001
      const drifted = beat != null && Math.abs(beat - wall) > 0.25
      t = Math.max(t, Math.min(duration, beat == null || drifted ? wall : beat))
      if (drifted && t < duration) syncSound()
      scrollTo({ top: t * step, behavior: 'instant' })
      if (t >= duration) pause()
    } else {
      const target = clamp(scrollY / (step * duration)) * duration
      if (Math.abs(target - t) > 0.021) t += (target - t) * (1 - Math.exp(-dt / 92))
    }
    if (!play && scrollY >= duration * step - 0.51 && t > duration - 0.023) t = duration
    const a = 1 - Math.exp(-dt / 132)
    x += a * (ax - x)
    y += a * (ay - y)
    steer += a * (lean - steer)
    if (play && dt > 36) slow += dt > 90 ? 3 : 1
    else if (dt < 29) slow = Math.max(slow - 1, 0)
    if (slow >= 10 && quality > 0.48) {
      quality *= 0.72
      slow = 0
      engine.resize(quality)
    }
    const turn = steer * clamp((t - 11) * 0.4) * clamp((29 - t) * 0.35)
    engine.draw(t, clock, course, x, y, turn)
    if (t !== previous) {
      const intro = clamp(t / 1.19)
      root.style.setProperty('--intro', String(1 - intro * intro))
      root.style.setProperty('--type-scale', String(intro === 1 ? 1 : 1 / (1 - 0.89 * intro * intro)))
      root.style.setProperty('--arrival', String(clamp((t - 31.6) / 2.3)))
      root.style.setProperty('--progress', String(t / duration))
      const p = stage()
      if (p !== phase) status()
      previous = t
    }
    if (
      play ||
      Math.abs(x - ax) + Math.abs(y - ay) + Math.abs(lean - steer) > 0.002 ||
      Math.abs(t - was) > 0.001
    )
      wake()
    else if (!engine.software) timer = window.setTimeout(wake, t > 31 ? 100 : 55)
  }
  function resize() {
    width = innerWidth
    height = innerHeight
    step = Math.max(1, (root.offsetHeight - innerHeight) / duration)
    engine.resize()
    scrollTo({ top: t * step, behavior: 'instant' })
    wake()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(root)
  observer.observe(canvas)
  function key(e: KeyboardEvent) {
    if (e.key === 'Escape') pause()
    if (e.target instanceof HTMLElement && e.target.closest('button,a,dialog,input,select,textarea')) return
    if (['Tab', 'ArrowDown', 'ArrowUp', 'Home', 'End', 'PageDown', 'PageUp'].includes(e.key)) pause()
    if (e.key === ' ') {
      e.preventDefault()
      if (!e.repeat) start()
    }
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault()
      seek(t + (e.key === 'ArrowRight' ? 1 : -1) * 1.5)
    }
  }
  window.addEventListener('keydown', key, { signal })
  window.addEventListener('wheel', pause, events)
  window.addEventListener('touchmove', pause, events)
  window.addEventListener('scroll', wake, events)
  window.addEventListener(
    'pointermove',
    (e) => {
      if (engine.software && drag == null) {
        interaction()
        return
      }
      if (e.pointerType === 'mouse' || drag != null) {
        ax = (e.clientX / innerWidth - 0.5) * 2
        ay = (0.5 - e.clientY / innerHeight) * 2
        if (drag != null && t > 11 && t < 29) {
          lean += ((e.clientX - drag) * 3.8) / innerWidth
          drag = e.clientX
        }
        wake()
        interaction()
      }
    },
    events,
  )
  root.addEventListener(
    'pointerdown',
    (e) => {
      interaction()
      if ((e.target as HTMLElement).closest('a,button,input,dialog,select,textarea')) return
      click = e.button === 0 && !play && e.isPrimary
      drag = downX = e.clientX
      downY = e.clientY
      if (play) pause()
    },
    events,
  )
  const end = () => {
    drag = null
    click = false
  }
  window.addEventListener(
    'pointerup',
    (e) => {
      const single = click && e.isPrimary && Math.hypot(e.clientX - downX, e.clientY - downY) < 7
      end()
      if (!single || play) return
      const target = engine.pick(e.clientX, e.clientY)
      if (target === 'launch' && phase === 0) start()
      else if (target === 'bio' || target === 'studio') visit(target)
    },
    events,
  )
  window.addEventListener('pointercancel', end, events)
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) {
        pause()
        cancelAnimationFrame(frame)
        frame = 0
        clearTimeout(timer)
      } else {
        last = 0
        wake()
      }
    },
    { signal },
  )
  t = clamp(Number(query.get('t')) / duration || 0) * duration
  if (location.hash === '#work') t = duration
  resize()
  cancelAnimationFrame(frame)
  draw(performance.now())
  return {
    start,
    pause,
    sound,
    seek,
    switchPath(n: number) {
      if (n === course) return
      pause()
      course = n
      lean = steer = 0
      const u = new URL(location.href)
      u.searchParams.set('course', n ? 'umbra' : 'flare')
      u.searchParams.delete('t')
      if (location.protocol !== 'file:') history.replaceState(null, '', u)
      wake()
    },
    dispose() {
      controller.abort()
      observer.disconnect()
      audio?.dispose()
      clearTimeout(idle)
      clearTimeout(timer)
      cancelAnimationFrame(frame)
      engine.dispose()
    },
  }
}

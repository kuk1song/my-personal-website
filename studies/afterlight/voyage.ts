import type { makeRenderer } from './renderer'
import music from './tide.mp3'

const clamp = (t: number) => Math.min(1, Math.max(0, t))
const smooth = (t: number) => {
  const a = clamp(t)
  return a * a * (3 - 2 * a)
}
export const duration = 60
const cuts = [0.035, 7, 15.9, 19, 28.9, 36, 46.5, 53.7, 59.96]
export function chapter(t: number) {
  const next = cuts.findIndex((cut) => cut > t)
  return next < 0 ? cuts.length : next
}
const section = (t: number) => (t < 17.5 ? 0 : t < 32 ? 1 : t < 49 ? 2 : 3)
export type Edition = 'halo' | 'veil'
export type State = { time: number; playing: boolean; muted: boolean; active: boolean; failed: boolean }
export function voyage(
  el: HTMLElement,
  view: ReturnType<typeof makeRenderer>,
  edition: Edition,
  send: (state: State) => void,
) {
  const params = new URLSearchParams(location.search)
  const abort = new AbortController()
  const signal = abort.signal,
    passive = { signal, passive: true }
  const slider = el.querySelector<HTMLInputElement>('.al-track input')
  const screen = el.querySelector<HTMLDivElement>('.al-screen')
  let t = location.hash === '#work' ? duration : clamp((Number(params.get('t')) || 0) / duration) * duration
  let step = 1,
    w = 0,
    h = 0,
    last = 0,
    frame = 0,
    timer = 0,
    idle = 0,
    quality = 1,
    slow = 0
  let pin = 0,
    base = 0,
    clock = t,
    x = 0,
    y = 0,
    rx = 0,
    ry = 0,
    angle = 0,
    target = 0
  let dragging = false,
    grab = 0,
    origin = 0,
    continueDrag = false
  let playing = false,
    muted = false,
    failed = false,
    active = false
  let audio: HTMLAudioElement
  let request = 0,
    prev = -1,
    stage = -1
  // React updates at scene boundaries. Only shader uniforms and compositor properties change per frame.
  function announce() {
    stage = chapter(t)
    send({ time: t, playing, muted, active, failed })
  }
  function wake() {
    clearTimeout(timer)
    if (!frame && !signal.aborted && !document.hidden) frame = requestAnimationFrame(draw)
  }
  function show() {
    el.classList.remove('al-quiet')
    clearTimeout(idle)
    if (playing) idle = window.setTimeout(() => el.classList.add('al-quiet'), 2400)
  }
  function align() {
    const token = ++request
    if (muted || !playing) {
      audio?.pause()
      return
    }
    audio ??= new Audio(music)
    audio.volume = 0.83
    audio.currentTime = t
    void audio
      .play()
      .then(() => {
        if (token !== request || signal.aborted) return
        if (Math.abs(audio.currentTime - t) > 0.12) audio.currentTime = t
        if (failed) {
          failed = false
          announce()
        }
      })
      .catch(() => {
        if (token === request && !signal.aborted) {
          failed = true
          announce()
        }
      })
  }
  function pause() {
    if (!playing) return
    playing = false
    align()
    show()
    announce()
    wake()
  }
  function seek(sec: number) {
    pause()
    const prevSection = section(t)
    t = clamp(sec / duration) * duration
    if (section(t) !== prevSection || t < 0.24 || t > 59.94) {
      target = angle = 0
      active = false
    }
    scrollTo({ top: t * step, behavior: 'instant' })
    prev = -1
    announce()
    wake()
  }
  function run() {
    if (playing) return pause()
    if (t >= 59.96) seek(0)
    base = t
    pin = performance.now()
    playing = true
    align()
    show()
    announce()
    wake()
  }
  function sound() {
    muted = !muted
    if (playing) align()
    show()
    announce()
  }
  function steer() {
    active = !active
    target = active ? (t < 16 ? -0.87 : t < 30 ? 1.12 : -1.08) : 0
    show()
    announce()
    wake()
  }
  function resize() {
    w = innerWidth
    h = innerHeight
    step = Math.max(1, (el.offsetHeight - h) / duration)
    view.resize()
    scrollTo({ top: t * step, behavior: 'instant' })
    wake()
  }
  function draw(now: number) {
    frame = 0
    if (signal.aborted || document.hidden) return
    if (w !== innerWidth || h !== innerHeight) resize()
    const dt = last ? Math.max(1, Math.min(125, now - last)) : 16
    last = now
    clock += dt * 0.001
    const before = t
    if (playing) {
      const wall = base + Math.max(0, now - pin) * 0.001
      if (
        audio &&
        !audio.paused &&
        !muted &&
        audio.readyState >= 2 &&
        Math.abs(audio.currentTime - wall) > 0.27 &&
        wall < 59.8
      ) {
        audio.currentTime = wall
      }
      t = Math.min(duration, wall)
      scrollTo({ top: t * step, behavior: 'instant' })
      if (t >= duration) pause()
    } else {
      const desired = clamp(scrollY / (step * duration)) * duration
      if (Math.abs(t - desired) > 0.018) t += (desired - t) * (1 - Math.exp(-dt / 115))
      if (desired < 0.001 && t < 0.022) t = 0
      if (desired > 59.99 && t > 59.975) t = duration
    }
    if (section(before) !== section(t)) {
      target = 0
      active = false
    }
    const a = 1 - Math.exp(-dt / 188)
    x += a * (rx - x)
    y += a * (ry - y)
    angle += (target - angle) * (1 - Math.exp(-dt / (dragging ? 106 : 625)))
    if (playing && dt > 42) slow++
    else if (dt < 33) slow = Math.max(slow - 1, 0)
    if (slow >= 15 && quality > 0.56) {
      quality *= 0.76
      slow = 0
      view.resize(quality)
    }
    view.draw(t, clock, edition === 'veil', x, y, angle)
    if (t !== prev) {
      const intro = clamp(t / 5.45)
      el.style.setProperty('--first', String(1 - smooth((intro - 0.36) / 0.64)))
      el.style.setProperty('--type', String(intro === 1 ? 1 : 1 / (1 - 0.941 * intro ** 2)))
      el.style.setProperty('--arrival', String(smooth((t - 53.7) / 2.8)))
      el.style.setProperty('--progress', String(t / duration))
      slider.value = String(t)
      if (chapter(t) !== stage) announce()
      prev = t
    }
    if (
      playing ||
      Math.abs(x - rx) + Math.abs(y - ry) + Math.abs(target - angle) > 0.002 ||
      Math.abs(t - before) > 0.001
    )
      wake()
    else if (!view.cpu && !el.querySelector('dialog[open]'))
      timer = window.setTimeout(wake, t >= 53.7 ? 105 : 65)
  }
  const obs = new ResizeObserver(resize)
  obs.observe(el)
  obs.observe(screen)
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape') pause()
      if ((e.target as HTMLElement).closest('dialog,input,select')) return
      if (e.key === 'Tab') {
        show()
        return
      }
      if (e.key === 'Home' || e.key === 'End') {
        e.preventDefault()
        seek(e.key === 'Home' ? 0 : duration)
      }
      if (e.key === ' ' && !(e.target as HTMLElement).closest('a,button')) {
        e.preventDefault()
        if (!e.repeat) run()
      }
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault()
        seek(t + (e.key === 'ArrowRight' ? 2 : -2))
      }
      if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown'].includes(e.key)) pause()
    },
    { signal },
  )
  window.addEventListener('wheel', pause, passive)
  window.addEventListener('scroll', wake, passive)
  screen.addEventListener(
    'pointerdown',
    (e) => {
      show()
      if ((e.target as HTMLElement).closest('button,a,input,label,select,.al-works')) return
      dragging = true
      grab = origin = e.clientX
      continueDrag = playing
      if (playing) pause()
    },
    passive,
  )
  window.addEventListener(
    'pointermove',
    (e) => {
      if (!dragging && e.pointerType !== 'mouse') return
      if (dragging) {
        target = Math.max(-1.32, Math.min(1.32, target + (3.1 * (e.clientX - grab)) / w))
        grab = e.clientX
      }
      rx = (e.clientX / w) * 2 - 1
      ry = 1 - (e.clientY / h) * 2
      show()
      wake()
    },
    passive,
  )
  function release(event: PointerEvent) {
    const resume = dragging && continueDrag && event.type === 'pointerup' && Math.abs(grab - origin) > 12
    dragging = false
    continueDrag = false
    if (resume && !playing) run()
  }
  window.addEventListener('pointerup', release, passive)
  window.addEventListener('pointercancel', release, passive)
  window.addEventListener('touchmove', pause, passive)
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
  resize()
  cancelAnimationFrame(frame)
  draw(performance.now())
  return {
    run,
    pause,
    sound,
    seek,
    steer,
    wake,
    change(next: Edition) {
      pause()
      edition = next
      angle = target = 0
      active = false
      if (location.protocol !== 'file:') {
        const url = new URL(location.href)
        url.searchParams.set('edition', next)
        history.replaceState(null, '', url)
      }
      announce()
      wake()
    },
    dispose() {
      abort.abort()
      obs.disconnect()
      cancelAnimationFrame(frame)
      clearTimeout(idle)
      clearTimeout(timer)
      request++
      audio?.pause()
      audio?.removeAttribute('src')
      audio?.load()
      view.dispose()
    },
  }
}

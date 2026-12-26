const clamp = (value: number) => Math.min(1, Math.max(0, value))
function ease(low: number, high: number, t: number) {
  const x = clamp((t - low) / (high - low))
  return x * x * (3 - 2 * x)
}

// Each stop has its own vanishing point. Measure it in layout coordinates,
// independent of the current transform, on resize or when a typeface loads.
export function passage(track: HTMLElement) {
  const scenes = Array.from(track.querySelectorAll<HTMLElement>('.stage')).map((el) => ({
    el,
    title: el.querySelector<HTMLElement>('.title'),
    x: 0,
    y: 0,
  }))
  const probe = track.querySelector<HTMLElement>('.visitor')
  const craft = probe.querySelector<HTMLElement>('.craft')
  const windowView = track.parentElement.querySelector<HTMLElement>('.porthole')
  const portrait = matchMedia('(orientation:portrait)')
  let previous = -1
  let tile = -1

  const frame = (time: number) => {
    if (time === previous) return
    previous = time
    if (windowView) {
      const fade = ease(0.045, 0.315, time)
      windowView.hidden = fade === 1
      windowView.style.opacity = String(1 - fade)
    }
    for (const [i, scene] of scenes.entries()) {
      const { el, x, y } = scene
      const t = time - i
      const emerging = ease(-0.49, -0.105, t)
      const leaving = ease(0.055, 0.57, t)
      const opacity = ease(-0.48, -0.17, t) * (1 - ease(0.205, 0.55, t))
      el.hidden = opacity === 0
      el.inert = t < -0.21 || t > 0.136
      if (el.hidden) continue
      // Move the optical axis into the heading before accelerating through it.
      // Supporting copy clears the frame early to keep controls out of the lens.
      const center = 1 - emerging + ease(0.055, 0.405, t)
      const scale = 1 / (1 + 4.2 * (1 - emerging) - 0.925 * Math.pow(leaving, 0.69))
      el.style.transform = 'translate3d(' + x * center + 'px,' + y * center + 'px,0) scale(' + scale + ')'
      el.style.opacity = String(opacity)
      el.style.setProperty('--details', String(ease(-0.295, -0.09, t) * (1 - ease(0.045, 0.225, t))))
    }
    const u = ease(0.54, 1, time)
    const v = ease(1.015, 1.53, time)
    const visible = ease(0.54, 0.76, time) * (1 - ease(1.355, 1.51, time))
    probe.hidden = visible === 0
    probe.inert = visible < 0.78
    if (!probe.hidden) {
      probe.style.opacity = String(visible)
      probe.style.transform =
        'translate3d(' +
        (9 * (1 - u) + (portrait.matches ? -65 : 56) * v) +
        'vw,' +
        (-7 * (1 - u) - (portrait.matches ? 14 : 42) * v) +
        'vh,0) scale(' +
        (0.18 + 0.82 * u + v * v * 3.6) +
        ')'
      const next = Math.round(12 * (u + v))
      if (tile !== next) {
        tile = next
        craft.style.backgroundPosition = (tile % 5) * 25 + '% ' + Math.floor(tile / 5) * 25 + '%'
      }
    }
  }
  track.dataset.flying = ''
  function measure() {
    for (const scene of scenes) {
      const { el, title } = scene
      if (el.hidden) continue
      let x = title.offsetWidth / 2
      let y = title.offsetHeight / 2
      let node: HTMLElement = title
      while (node && node !== el) {
        x += node.offsetLeft
        y += node.offsetTop
        node = node.offsetParent as HTMLElement
      }
      scene.x = el.clientWidth / 2 - x
      scene.y = el.clientHeight / 2 - y
      el.style.transformOrigin = x + 'px ' + y + 'px'
    }
    if (previous >= 0) {
      const current = previous
      previous = -1
      frame(current)
    }
  }
  const observer = new ResizeObserver(measure)
  for (const { title } of scenes) {
    observer.observe(title)
    observer.observe(title.parentElement)
  }
  observer.observe(track)
  measure()
  return {
    frame,
    clear: () => {
      observer.disconnect()
      delete track.dataset.flying
      if (windowView) {
        windowView.hidden = false
        windowView.style.removeProperty('opacity')
      }
      for (const el of [...scenes.map((scene) => scene.el), probe]) {
        el.hidden = false
        el.inert = false
        for (const prop of ['opacity', 'transform', 'transform-origin', '--details'])
          el.style.removeProperty(prop)
      }
    },
  }
}

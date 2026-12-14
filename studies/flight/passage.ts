const clamp = (value: number) => Math.min(1, Math.max(0, value))
function ease(low: number, high: number, t: number) {
  const x = clamp((t - low) / (high - low))
  return x * x * (3 - 2 * x)
}

// Project each HTML scene around the same vanishing point as the approach.
// The track still owns the native scroll position, anchors and back navigation.
export function passage(track: HTMLElement) {
  const scenes = Array.from(track.querySelectorAll<HTMLElement>('.stage'))
  const greeter = track.querySelector<HTMLElement>('.visitor')
  const depart = track.querySelector<HTMLElement>('.depart')
  let previous = -1
  const frame = (time: number) => {
    if (time === previous) return
    previous = time
    for (const [i, el] of scenes.entries()) {
      const t = time - i
      const emerging = ease(-0.56, -0.11, t)
      const leaving = ease(0.06, 0.61, t)
      const opacity = ease(-0.54, -0.205, t) * (1 - ease(0.13, 0.535, t))
      el.hidden = opacity === 0
      el.inert = opacity < 0.54
      if (el.hidden) continue
      const z = 1 + 3.45 * (1 - emerging) - 0.84 * leaving
      const scale = 1 / z
      const bank = i === 1 ? -1 : i === 2 ? 1 : 0
      el.style.transform = 'translate3d(' + bank * 7 * (1 - emerging) + '%,0,0) scale(' + scale + ')'
      el.style.opacity = String(opacity)
    }
    depart.style.opacity = String(1 - ease(0.015, 0.19, time))
    depart.inert = time > 0.13
    const u = ease(0.45, 0.92, time)
    const v = ease(1.09, 1.53, time)
    const approach = Math.min(1, u * 2.7) * (1 - ease(0.16, 0.88, v))
    greeter.hidden = approach === 0
    greeter.inert = approach < 0.75
    if (!greeter.hidden) {
      greeter.style.opacity = String(approach)
      greeter.style.transform =
        'translate3d(' +
        (110 * (1 - u) + 145 * v) +
        '%,' +
        (-46 * (1 - u) - 95 * v) +
        '%) scale(' +
        (0.21 + 0.79 * u + v * 1.6) +
        ')'
    }
  }
  track.dataset.flying = ''
  return {
    frame,
    clear: () => {
      delete track.dataset.flying
      for (const el of [...scenes, depart, greeter]) {
        el.hidden = false
        el.inert = false
        el.style.removeProperty('opacity')
        el.style.removeProperty('transform')
      }
    },
  }
}

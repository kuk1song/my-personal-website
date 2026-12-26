import hull from './contact/hull.mp3'
import pass from './contact/pass.mp3'
import dust from './contact/dust.mp3'

// Spatial cues share the score's AudioContext. No downloads before opt-in.
// Fetch failures here should never take out the adaptive music.
export function effects(ctx: AudioContext, rail: HTMLElement, signal: AbortSignal) {
  const buffers = new Map<string, AudioBuffer>()
  const live = new Set<AudioBufferSourceNode>()
  const cues = [
    { peak: 0.59, lead: 0.195, at: 1.23, clip: pass, volume: 1.04, rate: 1 },
    { peak: 1.56, lead: 0.135, at: 0.854, clip: dust, volume: 0.86, rate: 1 },
    { peak: 2.43, lead: 0.145, at: 0.854, clip: dust, volume: 0.71, rate: 1.22 },
  ]
  const fetched = [hull, pass, dust].map(async (url) => {
    try {
      const result = await fetch(url, { signal })
      if (result.ok) buffers.set(url, await ctx.decodeAudioData(await result.arrayBuffer()))
    } catch {
      /* Optional, including during teardown. */
    }
  })
  let last = -Infinity
  let pending = 0
  let enabled = false
  let prev = scrollY / (rail.offsetHeight / 3)
  function trigger(url: string, gain: number, pan: number, rate = 1, offset = 0) {
    if (!buffers.has(url) || !enabled || signal.aborted || document.hidden) return
    const source = ctx.createBufferSource()
    const level = ctx.createGain()
    const stereo = ctx.createStereoPanner()
    source.buffer = buffers.get(url)
    source.playbackRate.value = rate
    level.gain.value = gain
    stereo.pan.value = pan * 0.05
    stereo.pan.linearRampToValueAtTime(pan, ctx.currentTime + (url === pass ? 1.38 : 0.97) / rate)
    source.connect(level).connect(stereo).connect(ctx.destination)
    source.onended = () => live.delete(source)
    live.add(source)
    source.start(0, offset)
    return true
  }
  return {
    resume(knock: boolean) {
      if (!enabled) prev = scrollY / (rail.offsetHeight / 3)
      enabled = true
      if (!knock) return
      const ticket = ++pending
      void fetched[0].then(() => {
        if (ticket === pending && scrollY < rail.offsetHeight * 0.02 && trigger(hull, 0.91, -0.22))
          rail.dispatchEvent(new Event('knock'))
      })
    },
    move(t: number) {
      const from = prev
      prev = t
      if (
        !rail.hasAttribute('data-flying') ||
        !enabled ||
        ctx.currentTime - last < 1.6 ||
        Math.abs(t - from) > 0.34
      )
        return
      const flip = rail.parentElement.dataset.route === 'eclipse' ? -1 : 1
      for (const [i, c] of cues.entries()) {
        const delta = Math.abs(c.peak - t)
        if (Math.abs(c.peak - from) <= c.lead || delta >= c.lead || delta >= Math.abs(c.peak - from)) continue
        const rate = c.rate * (t < from ? 0.87 : 1)
        if (trigger(c.clip, c.volume, (i === 1 ? 0.68 : -0.72) * flip, rate, c.at * (1 - delta / c.lead)))
          last = ctx.currentTime
      }
    },
    stop() {
      ++pending
      enabled = false
      for (const source of live) source.stop()
      live.clear()
    },
  }
}

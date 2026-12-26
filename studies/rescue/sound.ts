import score from './audio/score.mp3'
import breach from './audio/breach.mp3'
import hatch from './audio/hatch.mp3'
import burn from './audio/burn.mp3'
import taps from '../flight/contact/hull.mp3?url'
import pass from '../flight/contact/pass.mp3?url'
import dust from '../flight/contact/dust.mp3?url'

// Clips are measured from the first decoded sample. Each cue is scheduled
// against the same sample clock so seeking works even when rendering slows.
const timeline: [string, number, number, number, number][] = [
  [score, 0, 0.54, 1, 0],
  [breach, 0.257, 0.78, 1, -0.28],
  [taps, 0.995, 1.15, 1, -0.05],
  [hatch, 2.5, 0.7, 1, 0.32],
  [burn, 3.98, 0.52, 0.9, 0],
  [pass, 7.26, 1.08, 0.96, 0.78],
  [burn, 8.36, 0.34, 1.17, 0.35],
  [dust, 13.65, 0.57, 0.91, -0.6],
  [pass, 13.52, 0.51, 1.12, -0.63],
  [dust, 16.76, 0.66, 1.19, 0.47],
  [breach, 17.39, 0.24, 1.33, -0.32],
  [pass, 19.03, 0.58, 0.84, 0.71],
  [burn, 23.24, 0.24, 0.8, -0.4],
  [pass, 26.61, 0.39, 0.66, 0.14],
  [burn, 27.83, 0.24, 0.66, 0],
]
export function soundtrack() {
  const ctx = new AudioContext()
  const cache = new Map<string, Promise<AudioBuffer>>()
  const abort = new AbortController()
  const bus = ctx.createGain(),
    limiter = ctx.createDynamicsCompressor()
  limiter.threshold.value = -5
  limiter.ratio.value = 8
  limiter.knee.value = 5
  bus.connect(limiter).connect(ctx.destination)
  const active = new Set<AudioBufferSourceNode>()
  let generation = 0,
    origin = 0,
    muted = false
  function load(url: string) {
    if (!cache.has(url))
      cache.set(
        url,
        fetch(url, { signal: abort.signal, priority: url === score ? 'high' : 'auto' }).then(async (r) => {
          if (!r.ok) throw Error('Unavailable audio')
          return ctx.decodeAudioData(await r.arrayBuffer())
        }),
      )
    return cache.get(url)
  }
  function stop() {
    generation++
    for (const src of active) src.stop()
    active.clear()
  }
  function play(t: number, course: number, fail: () => void) {
    stop()
    const token = generation
    origin = ctx.currentTime - t + 0.02
    void ctx.resume().catch(fail)
    let reported = false
    for (const [url, start, gain, rate, pan] of timeline) {
      void load(url)
        .then((buf) => {
          if (token !== generation || abort.signal.aborted) return
          const cue = origin + start,
            now = ctx.currentTime
          const offset = Math.max(0, now - cue) * rate
          if (offset >= buf.duration) return
          const source = ctx.createBufferSource(),
            channel = ctx.createGain()
          source.buffer = buf
          source.playbackRate.value = rate
          channel.gain.value = gain
          channel.gain.setValueAtTime(offset > 0 ? 0 : gain, Math.max(cue, now))
          channel.gain.linearRampToValueAtTime(gain, Math.max(cue, now) + 0.018)
          source.connect(channel)
          if (pan && ctx.createStereoPanner) {
            const panNode = ctx.createStereoPanner()
            const side = pan * (course ? -1 : 1)
            panNode.pan.setValueAtTime(-side * 0.29, Math.max(cue, now))
            panNode.pan.linearRampToValueAtTime(
              side,
              Math.max(now + 0.05, cue + (buf.duration * 0.77) / rate),
            )
            channel.connect(panNode).connect(bus)
          } else channel.connect(bus)
          active.add(source)
          source.onended = () => active.delete(source)
          source.start(Math.max(cue, now), offset)
        })
        .catch(() => {
          if (token === generation && url === score && !reported) {
            reported = true
            fail()
          }
        })
    }
  }
  return {
    play,
    stop,
    time: () => (ctx.state === 'running' ? ctx.currentTime - origin : null),
    mute(value: boolean) {
      muted = value
      bus.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.022)
    },
    dispose() {
      stop()
      abort.abort()
      void ctx.close()
    },
  }
}

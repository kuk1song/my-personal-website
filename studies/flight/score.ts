import { effects } from './effects'
import url from './transit.mp3'

// The three movements share an eight-bar clock, including when flying backwards.
const secondsPerLoop = 32
const guard = 0.125
const segment = secondsPerLoop + 2 * guard
const levels = (position: number) => {
  const leg = position <= 1 ? 0 : 1
  const phase = leg + Math.max(0, Math.min(1, (position - leg - 0.17) / 0.7))
  return [0, 1, 2].map((i) => Math.cos((Math.min(1, Math.abs(phase - i)) * Math.PI) / 2))
}

export function createScore(track: HTMLElement) {
  const ctx = new AudioContext()
  const controller = new AbortController()
  const fx = track.closest('.film') ? effects(ctx, track, controller.signal) : null
  const master = ctx.createGain()
  master.gain.value = 0
  master.connect(ctx.destination)
  const channels = [0, 1, 2].map(() => {
    const node = ctx.createGain()
    node.connect(master)
    return node
  })
  let step = track.offsetHeight / 3
  let loaded: Promise<void> | undefined
  let release = 0
  let requested = false
  let solo = 0
  const targets = [-1, -1, -1]
  function move() {
    if (!requested) return
    fx?.move(scrollY / step)
    const gains = levels(scrollY / step)
    channels.forEach((node, i) => {
      const target = solo === 0 ? gains[i] : Number(solo === i + 1)
      if (targets[i] === target) return
      targets[i] = target
      node.gain.setTargetAtTime(target, ctx.currentTime, 0.115)
    })
  }
  const resize = new ResizeObserver(() => {
    step = track.offsetHeight / 3
    move()
  })
  resize.observe(track)
  window.addEventListener('scroll', move, { passive: true })
  async function load() {
    const response = await fetch(url, { signal: controller.signal })
    if (!response.ok) throw new Error('Score unavailable')
    const audio = await ctx.decodeAudioData(await response.arrayBuffer())
    if (controller.signal.aborted) return
    if (Math.abs(audio.duration - 3 * segment) > 0.25) throw new Error('Incomplete score')
    // Some MP3 decoders leave encoder delay in the PCM buffer.
    const delay = audio.duration - 3 * segment > 0.03 ? 1105 / 32000 : 0
    const cue = ctx.currentTime + 0.035
    channels.forEach((channel, i) => {
      const loop = ctx.createBufferSource()
      loop.buffer = audio
      loop.loop = true
      loop.loopStart = i * segment + guard + delay
      loop.loopEnd = loop.loopStart + secondsPerLoop
      loop.connect(channel)
      loop.start(cue, loop.loopStart)
    })
    move()
  }
  return {
    async play(part: number, knock = false) {
      requested = true
      clearTimeout(release)
      const start = ctx.currentTime
      fx?.resume(knock)
      solo = part
      move()
      loaded ??= load()
      await Promise.all([ctx.resume(), loaded])
      if (requested) {
        // Leave the two knocks clear before the music comes up.
        master.gain.cancelScheduledValues(ctx.currentTime)
        if (knock) master.gain.setTargetAtTime(0.055, ctx.currentTime, 0.045)
        master.gain.setTargetAtTime(
          0.61,
          knock ? Math.max(ctx.currentTime, start + 0.69) : ctx.currentTime,
          0.095,
        )
      }
    },
    pause() {
      fx?.stop()
      requested = false
      clearTimeout(release)
      master.gain.cancelScheduledValues(ctx.currentTime)
      master.gain.setTargetAtTime(0, ctx.currentTime, 0.024)
      release = window.setTimeout(() => {
        if (!requested && ctx.state === 'running') void ctx.suspend()
      }, 155)
    },
    dispose() {
      fx?.stop()
      requested = false
      clearTimeout(release)
      controller.abort()
      resize.disconnect()
      window.removeEventListener('scroll', move)
      void ctx.close()
    },
  }
}

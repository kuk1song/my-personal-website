import { useState, useRef, useEffect } from 'react'

// A quiet, slowly beating open chord. Nothing starts until a user gesture.
function createAmbience() {
  const audio = new AudioContext()
  const master = audio.createGain()
  master.gain.value = 0
  master.connect(audio.destination)
  for (const [i, hz] of [110, 164.81, 220.3, 329.63, 440, 554.37, 659.6].entries()) {
    const tone = audio.createOscillator(),
      swell = audio.createOscillator()
    const gain = audio.createGain(),
      depth = audio.createGain()
    gain.gain.value = 0.065 / (1 + i)
    depth.gain.value = gain.gain.value * 0.92
    swell.frequency.value = 0.04 + 0.011 * i
    swell.connect(depth).connect(gain.gain)
    tone.frequency.value = hz
    tone.connect(gain).connect(master)
    tone.start()
    swell.start()
  }
  master.gain.setTargetAtTime(0.65, audio.currentTime, 0.5)
  return audio
}

export default function Sound() {
  const [enabled, setEnabled] = useState(false)
  const audio = useRef<AudioContext>()
  useEffect(() => {
    const update = () => {
      if (!audio.current) return
      if (document.hidden || !enabled) void audio.current.suspend()
      else void audio.current.resume()
    }
    update()
    document.addEventListener('visibilitychange', update)
    return () => document.removeEventListener('visibilitychange', update)
  }, [enabled])
  useEffect(
    () => () => {
      void audio.current?.close()
    },
    [],
  )
  if (!window.AudioContext) return null
  return (
    <button
      className="sound"
      aria-label="Ambient sound"
      aria-pressed={enabled}
      onClick={() => {
        audio.current ??= createAmbience()
        setEnabled(!enabled)
      }}
    >
      <span aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
        <i />
      </span>
      Sound {enabled ? 'on' : 'off'}
    </button>
  )
}

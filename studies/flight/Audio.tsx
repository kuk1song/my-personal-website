import { useState, useRef, useEffect, useCallback, type RefObject } from 'react'
import { AudioLines, Check, ChevronUp, Music2 } from 'lucide-react'
import beacon from '../assets/beacon.mp3'
import { createScore } from './score'

const tracks = ['Transit · Adaptive', 'I   Daybreak', 'II   Rings', 'III   Home', 'Far Beacon']

export default function Audio({ track }: { track: RefObject<HTMLDivElement> }) {
  const audio = useRef<HTMLAudioElement>(null)
  const score = useRef<ReturnType<typeof createScore> | null>(null)
  const picker = useRef<HTMLInputElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const menu = useRef<HTMLButtonElement>(null)
  const [selected, setSelected] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [busy, setBusy] = useState(false)
  const [open, setOpen] = useState(false)
  const [error, setError] = useState(false)
  const local = useRef('')
  const desired = useRef(false)
  const request = useRef(0)
  const invalidate = useCallback(() => ++request.current, [])
  const part = useRef(0)

  const pause = useCallback(() => {
    invalidate()
    score.current?.pause()
    audio.current.pause()
    setPlaying(false)
    setBusy(false)
  }, [invalidate])

  const play = useCallback(
    async (id: number, knock = false) => {
      const token = invalidate()
      part.current = id
      setSelected(id)
      desired.current = true
      setError(false)
      setBusy(true)
      try {
        if (id < 4) {
          audio.current.pause()
          score.current ??= createScore(track.current)
          await score.current.play(id, knock)
        } else {
          score.current?.pause()
          const source = id === 4 ? beacon : local.current
          if (audio.current.getAttribute('src') !== source) audio.current.src = source
          await audio.current.play()
        }
        if (token === request.current) setPlaying(true)
      } catch {
        if (token !== request.current) return
        desired.current = false
        score.current?.dispose()
        score.current = null
        setPlaying(false)
        setError(true)
      } finally {
        if (token === request.current) setBusy(false)
      }
    },
    [invalidate, track],
  )

  useEffect(() => {
    const rail = track.current
    const takeoff = () => void play(part.current, rail.parentElement.dataset.route === 'dawn')
    rail.addEventListener('takeoff', takeoff)
    const player = audio.current
    player.volume = 0.55
    const visibility = () => {
      if (!desired.current) return
      if (document.hidden) pause()
      else void play(part.current)
    }
    const outside = (e: Event) => {
      if (!box.current.contains(e.target as Node)) setOpen(false)
    }
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && menu.current?.getAttribute('aria-expanded') === 'true') {
        setOpen(false)
        menu.current.focus()
      }
    }
    document.addEventListener('visibilitychange', visibility)
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    document.addEventListener('keydown', escape)
    return () => {
      rail.removeEventListener('takeoff', takeoff)
      invalidate()
      player.pause()
      score.current?.dispose()
      URL.revokeObjectURL(local.current)
      document.removeEventListener('visibilitychange', visibility)
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [invalidate, play, pause, track])

  function choose(id: number, file?: File) {
    if (local.current) URL.revokeObjectURL(local.current)
    local.current = file ? URL.createObjectURL(file) : ''
    setOpen(false)
    menu.current.focus()
    void play(id)
  }

  return (
    <div ref={box} className="music">
      <audio ref={audio} loop preload="none" />
      <button
        className="listen"
        aria-pressed={playing}
        aria-busy={busy}
        aria-label="Soundtrack"
        title={playing ? 'Mute soundtrack' : 'Play soundtrack'}
        onClick={() => {
          if (desired.current) {
            desired.current = false
            pause()
          } else void play(selected)
        }}
      >
        <AudioLines />
        <span>{busy ? 'Loading…' : playing ? 'Sound on' : 'Sound off'}</span>
      </button>
      <button
        ref={menu}
        aria-label="Choose soundtrack"
        title="Choose soundtrack"
        aria-expanded={open}
        onClick={() => {
          setError(false)
          setOpen(!open)
        }}
      >
        <ChevronUp />
      </button>
      {open && (
        <div className="audio-menu" role="group" aria-label="Music">
          {tracks.map((label, i) => (
            <button key={label} aria-pressed={selected === i} onClick={() => choose(i)}>
              {label} {selected === i && <Check />}
            </button>
          ))}
          <button onClick={() => picker.current.click()}>
            Use local audio <Music2 />
          </button>
          <input
            hidden
            ref={picker}
            type="file"
            accept="audio/*"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) choose(5, file)
            }}
          />
          <small>Local files stay on this device.</small>
        </div>
      )}
      {error && <span role="alert">Couldn’t play audio. Try another track.</span>}
    </div>
  )
}

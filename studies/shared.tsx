import { useState, useRef, useEffect } from 'react'
import { ArrowUpRight, AudioLines, ChevronUp, Music2, Pause, Play } from 'lucide-react'
import score from './assets/beacon.mp3'

export const mail = 'mailto:shk741612898@gmail.com'
export const github = 'https://github.com/kuk1song'
export const linkedin = 'https://www.linkedin.com/in/haokun-song/'

export function Soundtrack({ files = false }: { files?: boolean }) {
  const audio = useRef<HTMLAudioElement>(null)
  const picker = useRef<HTMLInputElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const [playing, setPlaying] = useState(false)
  const [open, setOpen] = useState(false)
  const [error, setError] = useState(false)
  const [title, setTitle] = useState('Far Beacon')
  const local = useRef('')
  useEffect(() => {
    const player = audio.current
    player.volume = 0.55
    let resume = false
    const hide = () => {
      if (document.hidden) {
        resume = !player.paused
        player.pause()
      } else if (resume) {
        resume = false
        void player.play().catch(() => setError(true))
      }
    }
    const outside = (e: PointerEvent) => {
      if (!box.current.contains(e.target as Node)) setOpen(false)
    }
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('visibilitychange', hide)
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => {
      player.pause()
      URL.revokeObjectURL(local.current)
      document.removeEventListener('visibilitychange', hide)
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [])
  function toggle() {
    const player = audio.current
    if (player.paused) {
      setError(false)
      void player.play().catch(() => setError(true))
    } else player.pause()
  }
  function select(file?: File) {
    if (local.current) URL.revokeObjectURL(local.current)
    local.current = file ? URL.createObjectURL(file) : ''
    setTitle(file?.name || 'Far Beacon')
    audio.current.src = local.current || score
    setOpen(false)
    toggle()
  }
  return (
    <div ref={box} className="music">
      <audio
        ref={audio}
        src={score}
        loop
        preload="none"
        onPlaying={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      <button className="listen" aria-pressed={playing} aria-label="Soundtrack" onClick={toggle}>
        {playing ? <Pause /> : <AudioLines />}
        <span>{playing ? 'Sound on' : 'Sound off'}</span>
      </button>
      {files && (
        <button aria-label="Choose soundtrack" aria-expanded={open} onClick={() => setOpen(!open)}>
          <ChevronUp />
        </button>
      )}
      {open && (
        <div className="audio-menu">
          <strong>{title}</strong>
          <button onClick={() => select()}>
            <Play />
            Far Beacon
          </button>
          <button onClick={() => picker.current.click()}>
            <Music2 />
            Use local audio
          </button>
          <input
            hidden
            ref={picker}
            type="file"
            accept="audio/*"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) select(f)
              e.target.value = ''
            }}
          />
          <small>Plays only on this device.</small>
        </div>
      )}
      {error && <span role="alert">Couldn’t play audio. Try another track.</span>}
    </div>
  )
}
export function Contacts() {
  return (
    <div className="contacts">
      {[
        [mail, 'Email'],
        [github, 'GitHub'],
        [linkedin, 'LinkedIn'],
      ].map(([href, name]) => (
        <a key={href} href={href}>
          {name} <ArrowUpRight />
        </a>
      ))}
    </div>
  )
}

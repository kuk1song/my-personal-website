import { useState } from 'react'

export default function Visitor({ path, passive }: { path: number; passive: boolean }) {
  const [reply, setReply] = useState(false)
  const name = path === 0 ? 'relay probe' : 'survey satellite'
  return (
    <button
      type="button"
      disabled={passive}
      aria-hidden={passive}
      className={'visitor ' + ['relay', 'absent', 'survey'][path]}
      aria-label={'Signal the ' + name}
      onClick={() => setReply(true)}
      onAnimationEnd={(event) => {
        if (event.animationName === 'telemetry') setReply(false)
      }}
    >
      <span className="craft">
        {reply && <span className="beacon" role="status" aria-label="Signal received" />}
      </span>
    </button>
  )
}

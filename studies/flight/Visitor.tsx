import { useState } from 'react'

export default function Visitor({ crew }: { crew: boolean }) {
  const [greeting, setGreeting] = useState(false)
  const name = crew ? 'astronaut' : 'robot'
  return (
    <button
      type="button"
      className={'visitor ' + (crew ? 'eva' : 'bot')}
      aria-label={'Wave to the ' + name}
      onClick={() => setGreeting(true)}
      onBlur={() => setGreeting(false)}
    >
      <span
        className="floater"
        key={String(greeting)}
        onAnimationEnd={(e) => {
          if (e.animationName === 'hello') setGreeting(false)
        }}
      >
        <span className="wave" />
        {greeting && (
          <span className="response" role="status">
            Hello, Human!
          </span>
        )}
      </span>
    </button>
  )
}

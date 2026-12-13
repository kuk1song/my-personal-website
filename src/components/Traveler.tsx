import { useId } from 'react'

export default function Traveler() {
  const id = useId()
  const suit = `url(#${id}-suit)`
  const glass = `url(#${id}-glass)`
  return (
    <svg className="traveler" viewBox="0 0 124 126" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id={id + '-suit'} cx=".34" cy=".2" r=".83">
          <stop stopColor="#fff" />
          <stop offset=".46" stopColor="#fff6de" />
          <stop offset=".8" stopColor="#bcc8df" />
          <stop offset="1" stopColor="#6d699d" />
        </radialGradient>
        <linearGradient id={id + '-glass'} x2=".28" y2="1">
          <stop stopColor="#83c6e8" />
          <stop offset=".32" stopColor="#2e4572" />
          <stop offset=".75" stopColor="#161d37" />
          <stop offset="1" stopColor="#44436e" />
        </linearGradient>
      </defs>
      <ellipse cx="57" cy="118" rx="33" ry="6" fill="#192222" opacity=".3" />
      <rect x="27" y="58" width="56" height="41" rx="10" fill="#ec6c25" />
      <path d="M47 93L43 111M68 93L72 111" stroke={suit} strokeWidth="19" />
      <rect x="29" y="104" width="26" height="14" rx="6" fill={suit} />
      <rect x="61" y="104" width="26" height="14" rx="6" fill={suit} />
      <path d="M39 71Q25 76 25 89" stroke={suit} strokeWidth="16" strokeLinecap="round" />
      <circle cx="25" cy="92" r="9" fill="#ed722d" />
      <g transform="translate(6 -2)">
        <g className="wave">
          <path d="M74 74Q98 82 101 55" stroke={suit} strokeWidth="17" strokeLinecap="round" />
          <path d="M92 62L107 66" stroke="#f77930" strokeWidth="6" />
          <path
            d="M95 50L97 40Q98 35 102 37L103 43Q110 34 113 46Q117 58 105 60Q93 61 88 49Q88 44 95 50"
            fill={suit}
          />
        </g>
      </g>
      <rect x="34" y="55" width="48" height="47" rx="17" fill={suit} />
      <rect x="41" y="77" width="29" height="16" rx="5" fill="#626982" />
      <circle cx="48" cy="85" r="3" fill="#ff8842" />
      <path d="M55 84H65" stroke="#9eecff" strokeWidth="3" />
      <g transform="rotate(-9 56 40)">
        <rect x="11" y="28" width="90" height="27" rx="11" fill="#f98335" />
        <rect x="16" y="3" width="80" height="70" rx="34" fill={suit} />
        <rect x="21" y="18" width="64" height="46" rx="22" fill={glass} stroke="#fff4e8" strokeWidth="2" />
        <path d="M30 33Q35 24 48 24" stroke="white" opacity=".68" strokeLinecap="round" strokeWidth="4" />
        <g fill="#a5faff" className="eyes">
          <rect x="38" y="38" width="6" height="14" rx="3" />
          <rect x="61" y="38" width="6" height="14" rx="3" />
        </g>
      </g>
    </svg>
  )
}

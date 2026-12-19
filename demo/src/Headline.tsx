import { useEffect, useState } from 'react'
import { HEADLINES } from './headlines'

const EVERY = 3500 // ms between words
const MORPH = 500 // ms of goo

/**
 * "Toasts that [word] / into place." Only the mint word rotates. All words
 * share one inline-grid cell, so the slot is always as wide as the widest
 * word and the sentence never shifts. During a swap only that slot goes
 * through a soft SVG goo filter (small blur + alpha threshold): the old word
 * droops and drips away while the next one settles in.
 * Screen readers get one static sentence; reduced motion keeps word one.
 */
export function RotatingHeadline() {
  const [reduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [tick, setTick] = useState(0)
  const [morph, setMorph] = useState(false)
  const { before, words, after } = HEADLINES

  useEffect(() => {
    if (reduced) return
    let off = 0
    const t = window.setInterval(() => {
      if (document.hidden) return
      setTick((n) => n + 1)
      setMorph(true)
      off = window.setTimeout(() => setMorph(false), MORPH + 50)
    }, EVERY)
    return () => {
      clearInterval(t)
      clearTimeout(off)
    }
  }, [reduced])

  const cur = tick % words.length
  const prev = (tick - 1 + words.length) % words.length

  return (
    <h1 className="hero-title">
      <span className="sr-only">gooey-toast: morphing toast notifications for React</span>
      <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}>
        <filter id="hero-goo">
          <feGaussianBlur in="SourceGraphic" stdDeviation="2" />
          <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 14 -5" />
        </filter>
      </svg>
      <span aria-hidden="true">
        {before}{' '}
        <span className="headline-slot mint" data-morph={morph || undefined}>
          {words.map((w, i) => (
            <span key={w} className="headline-word" data-state={i === cur ? 'in' : morph && i === prev ? 'out' : undefined}>
              {w}
            </span>
          ))}
        </span>
        <br />
        {after}
      </span>
    </h1>
  )
}

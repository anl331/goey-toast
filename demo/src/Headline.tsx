import { useEffect, useState } from 'react'
import { HEADLINES } from './headlines'

const EVERY = 3500 // ms between phrases
const MORPH = 700 // ms of goo

function lines(text: string) {
  return text.split('\n').flatMap((part, i) => (i ? [<br key={i} />, part] : [part]))
}

/**
 * All phrases share one grid cell, so the cell is always as big as the
 * widest one and the layout never jumps. During a swap the outgoing phrase
 * blurs out and the incoming one sharpens in under an SVG goo filter (blur +
 * alpha threshold), so the letters melt into each other like metaballs.
 * Screen readers get one static sentence; reduced motion keeps phrase one.
 */
export function RotatingHeadline() {
  const [reduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [tick, setTick] = useState(0)
  const [morph, setMorph] = useState(false)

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

  const cur = tick % HEADLINES.length
  const prev = (tick - 1 + HEADLINES.length) % HEADLINES.length

  return (
    <h1 className="hero-title">
      <span className="sr-only">gooey-toast: morphing toast notifications for React</span>
      <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}>
        <filter id="hero-goo">
          <feGaussianBlur in="SourceGraphic" stdDeviation="3.5" />
          <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -8" />
        </filter>
      </svg>
      <span className="headline" aria-hidden="true" data-morph={morph || undefined}>
        {HEADLINES.map(([a, mint, b], i) => (
          <span key={i} className="headline-phrase" data-state={i === cur ? 'in' : morph && i === prev ? 'out' : undefined}>
            {lines(a)}
            <span className="mint">{mint}</span>
            {lines(b)}
          </span>
        ))}
      </span>
    </h1>
  )
}

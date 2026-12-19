import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { HEADLINES } from './headlines'

const EVERY = 3500 // ms between words
const MORPH = 640 // ms the goo filter is applied (it starts and ends as identity)

const IDENTITY = '1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0'
const GOO = '1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 16 -6'
// Filter timeline (SMIL, so it can be paused/scrubbed like the CSS word
// animations): identity → goo as the words start to cross-dissolve, hold
// while they merge, then a slow resolve back to identity, so the letters firm up
// into the real font with no visible step.
const KEY_TIMES = '0;0.12;0.6;1'
const SPLINES = '0.4 0 0.2 1;0 0 1 1;0.3 0 0.2 1'

/**
 * "Toasts that [word] / into place." Only the mint word rotates. The word
 * slot is exactly as wide as the current word (measured), and its width
 * glides to the next word's, so the word always sits right after "that" and
 * the centered line slides instead of jumping. During a swap only the slot
 * goes through a soft SVG goo filter: the old and new word cross-dissolve in
 * place and their letters merge. Screen readers get one static sentence; reduced
 * motion keeps word one.
 */
export function RotatingHeadline() {
  const [reduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [tick, setTick] = useState(0)
  const [morph, setMorph] = useState(false)
  const [widths, setWidths] = useState<number[]>([])
  const slotRef = useRef<HTMLSpanElement>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const { before, words, after } = HEADLINES

  // Measure every word (they share the slot's grid cell, hidden ones too).
  useLayoutEffect(() => {
    const slot = slotRef.current
    if (!slot) return
    const measure = () => setWidths([...slot.children].map((w) => (w as HTMLElement).offsetWidth))
    measure()
    document.fonts?.ready.then(measure).catch(() => {})
    const ro = new ResizeObserver(measure)
    ro.observe(slot.closest('h1') ?? slot)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    if (reduced) return
    let off = 0
    const t = window.setInterval(() => {
      if (document.hidden) return
      setTick((n) => n + 1)
      setMorph(true)
      const svg = svgRef.current
      svg?.querySelectorAll('animate').forEach((a) => a.beginElement())
      if (svg) svg.dataset.begin = String(svg.getCurrentTime()) // for frame-by-frame checks
      off = window.setTimeout(() => setMorph(false), MORPH)
    }, EVERY)
    return () => {
      clearInterval(t)
      clearTimeout(off)
    }
  }, [reduced])

  const cur = tick % words.length
  const prev = (tick - 1 + words.length) % words.length
  const dur = `${MORPH / 1000}s`

  return (
    <h1 className="hero-title">
      <span className="sr-only">gooey-toast: morphing toast notifications for React</span>
      <svg ref={svgRef} width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}>
        <filter id="hero-goo" x="-60%" y="-40%" width="220%" height="180%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="0">
            <animate attributeName="stdDeviation" values="0;3;3;0" keyTimes={KEY_TIMES} calcMode="spline" keySplines={SPLINES} dur={dur} begin="indefinite" fill="remove" />
          </feGaussianBlur>
          <feColorMatrix values={IDENTITY}>
            <animate attributeName="values" values={`${IDENTITY};${GOO};${GOO};${IDENTITY}`} keyTimes={KEY_TIMES} calcMode="spline" keySplines={SPLINES} dur={dur} begin="indefinite" fill="remove" />
          </feColorMatrix>
        </filter>
      </svg>
      <span aria-hidden="true">
        <span className="headline-line">
        {before}{' '}
        <span
          ref={slotRef}
          className="headline-slot mint"
          data-morph={morph || undefined}
          style={widths[cur] ? ({ width: `${widths[cur]}px` } as CSSProperties) : undefined}
        >
          {words.map((w, i) => (
            <span key={w} className="headline-word" data-state={i === cur ? 'in' : morph && i === prev ? 'out' : undefined}>
              {w}
            </span>
          ))}
        </span>
        </span>
        <br />
        {after}
      </span>
    </h1>
  )
}

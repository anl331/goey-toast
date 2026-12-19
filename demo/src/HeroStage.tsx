import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import type { SiteTheme } from './site'
import { GooeyToast } from 'goey-toast/internal'

/*
 * The hero stage plays the real toast component (not a mock) in a scripted
 * loop. The toasts are rendered standalone, outside Sonner, with no toastId:
 * they never dismiss anything, never announce to screen readers and never
 * play sounds (those live in gooeyToast(), which is not called here).
 *
 * Every expand and collapse is the component's own morph, driven only by
 * adding or removing a description. The slots around the toasts only handle
 * arriving, stepping back into the deck and leaving, and only while the toast
 * inside is a resting pill.
 *
 * Paused while off-screen; a still frame under prefers-reduced-motion.
 */

const NEVER = 1_000_000_000 // ms: never auto-collapse; the script decides

// [step, ms after the previous step]. Steps 4.1–4.5 raise the upload liquid.
const BEATS: [number, number][] = [
  [1, 500], //   A: default pill drops in
  [2, 900], //   A: expands with a description
  [3, 3400], //  A: collapses back to a pill
  [3.7, 1100], // A steps back into the deck (its text fades out)
  [4, 450], //   then B arrives loading, so the two never cross
  [4.1, 450], // B: the liquid starts to rise
  [4.2, 450],
  [4.3, 450],
  [4.4, 450],
  [4.5, 400], // B: full
  [5, 550], //   B: turns into success and expands
  [6, 3400], //  B: collapses
  [6.7, 1100], // B steps back, A one layer deeper
  [7, 450], //   then C arrives as an error pill
  [8, 600], //   C: expands with description and action
  [9, 3800], //  C leaves
  [10, 450], //  B leaves
  [11, 450], //  A leaves
]
const FILL: Record<number, number> = { 4: 0.04, 4.1: 0.2, 4.2: 0.43, 4.3: 0.61, 4.4: 0.84, 4.5: 1 }
const RESTART_AFTER = 1300 // pause on the empty stage before the next loop

const STILL = 8 // the frame shown under reduced motion

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const on = () => setReduced(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return reduced
}

// `more`: how many toasts sit behind the front one, shown as "+N" after its
// title like the library's collapsed deck (same --gooey-more-label variable).
function Slot({ depth, gone, more = 0, children }: { depth: number; gone: boolean; more?: number; children: ReactNode }) {
  return (
    <div
      className="stage-slot"
      data-depth={depth}
      data-gone={gone || undefined}
      data-more={more > 0 && !gone ? more : undefined}
      style={more > 0 && !gone ? ({ '--gooey-more-label': `"+${more}"` } as CSSProperties) : undefined}
    >
      {children}
    </div>
  )
}

export function HeroStage({ siteTheme }: { siteTheme: SiteTheme }) {
  const ref = useRef<HTMLDivElement>(null)
  const reduced = usePrefersReducedMotion()
  const [visible, setVisible] = useState(false)
  const [loop, setLoop] = useState({ cycle: 0, step: 0 })

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.15 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  // The stage shows the opposite theme to the site, for contrast. The toast
  // takes its theme from the shared toaster store and writes it as data-theme
  // on its wrapper; the library's dark/light CSS keys off that attribute, so
  // flip it right after React writes it (a MutationObserver callback runs
  // before the next paint, and before the theme view transition captures).
  const invert = siteTheme === 'dark' ? 'light' : 'dark'
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const flip = () => {
      el.querySelectorAll('.gooey-wrapper').forEach((w) => {
        if (w.getAttribute('data-theme') !== invert) w.setAttribute('data-theme', invert)
      })
    }
    flip()
    const mo = new MutationObserver(flip)
    mo.observe(el, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-theme'] })
    return () => mo.disconnect()
  }, [invert])

  const running = visible && !reduced

  // Deck sizing, as GooeyToaster does for Sonner: each back layer's blob is
  // stretched to the front blob's width (--gooey-deck-sx), so the per-layer
  // slot scale makes the deck shrink toward the back. The front morphs every
  // frame, so this follows it with a rAF loop while the stage is playing.
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const width = (slot: Element) => {
      try {
        return slot.querySelector<SVGGraphicsElement>('.gooey-blobPath')?.getBBox().width ?? 0
      } catch {
        return 0
      }
    }
    let raf = 0
    const sync = () => {
      const slots = [...el.querySelectorAll<HTMLElement>('.stage-slot')]
      const front = slots.find((s) => s.dataset.depth === '0')
      const frontW = front ? width(front) : 0
      for (const s of slots) {
        const w = s === front ? 0 : width(s)
        const sx = frontW && w ? String(Math.round((frontW / w) * 1000) / 1000) : ''
        if (s.style.getPropertyValue('--gooey-deck-sx') !== sx) {
          if (sx) s.style.setProperty('--gooey-deck-sx', sx)
          else s.style.removeProperty('--gooey-deck-sx')
        }
      }
      if (running) raf = requestAnimationFrame(sync)
    }
    // Under reduced motion (still frame) one pass after the toasts measure.
    const t = setTimeout(sync, running ? 0 : 300)
    return () => {
      clearTimeout(t)
      cancelAnimationFrame(raf)
    }
  }, [running])

  useEffect(() => {
    if (!running) return
    const timers: ReturnType<typeof setTimeout>[] = []
    const play = () => {
      let t = 0
      timers.push(setTimeout(() => setLoop((l) => ({ cycle: l.cycle + 1, step: 0 })), 0))
      for (const [step, wait] of BEATS) {
        t += wait
        timers.push(setTimeout(() => setLoop((l) => ({ ...l, step })), t))
      }
      timers.push(setTimeout(play, t + RESTART_AFTER))
    }
    // Each (re)start begins a fresh cycle so a paused loop never resumes mid-way.
    play()
    return () => timers.forEach(clearTimeout)
  }, [running])

  const s = reduced ? STILL : loop.step
  const timing = { displayDuration: NEVER }

  return (
    <div ref={ref} className="stage" data-gooey-elevated aria-hidden="true" inert>
      <div className="stage-stack" key={reduced ? 'still' : loop.cycle}>
        {s >= 1 && (
          <Slot depth={s < 3.7 ? 0 : s < 6.7 ? 1 : 2} gone={s >= 11}>
            <GooeyToast
              title="Ana mentioned you"
              type="default"
              phase="default"
              description={s === 2 ? 'Can you look over the launch notes before 3pm?' : undefined}
              timing={timing}
              showTimestamp={false}
              showProgress={false}
            />
          </Slot>
        )}
        {s >= 4 && (
          <Slot depth={s < 6.7 ? 0 : 1} gone={s >= 10} more={s < 6.7 ? 1 : 0}>
            <GooeyToast
              title={s >= 5 ? '3 files uploaded' : 'Uploading 3 files'}
              type="success"
              phase={s >= 5 ? 'success' : 'loading'}
              progress={FILL[s]}
              description={s === 5 ? 'report.pdf, notes.md and cover.png are synced.' : undefined}
              timing={timing}
              showTimestamp={false}
              showProgress={false}
            />
          </Slot>
        )}
        {s >= 7 && (
          <Slot depth={0} gone={s >= 9} more={s < 9 ? 2 : 0}>
            <GooeyToast
              title="Payment declined"
              type="error"
              phase="error"
              description={s >= 8 ? 'Your card was declined. Update billing to keep your plan.' : undefined}
              action={s >= 8 ? { label: 'Update card', onClick: () => {} } : undefined}
              timing={timing}
              showTimestamp={false}
              showProgress={false}
            />
          </Slot>
        )}
      </div>
    </div>
  )
}

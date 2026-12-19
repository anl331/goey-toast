import { useEffect, useLayoutEffect, useRef } from 'react'
import { Toaster } from 'sonner'
import type { GooeyToasterProps } from '../types'
import { animationPresets } from '../presets'
import { setGooeyPosition, setGooeyDir, setGooeySpring, setGooeyBounce, setGooeyVisibleToasts, setContainerHovered, setGooeySwipeToDismiss, setGooeyCloseOnEscape, setGooeyTheme, setGooeyMaxQueue, setGooeyQueueOverflow, setGooeyShowProgress, setGooeyCloseButton, setGooeyShowTimestamp, setGooeySound, setGooeySoundVolume } from '../context'
import { warmGooeySound } from '../sound'
import { gooeyToast, _getMostRecentActiveId } from '../gooey-toast'
import { AriaLiveAnnouncer } from './AriaLiveAnnouncer'

// Movement on either axis before a swipe picks its axis (see the swipe effect below)
const SWIPE_LOCK_PX = 10

export function GooeyToaster({
  position = 'bottom-right',
  duration,
  gap = 14,
  offset = '24px',
  theme = 'light',
  toastOptions,
  expand,
  closeButton,
  richColors,
  visibleToasts,
  dir,
  preset,
  spring,
  bounce,
  swipeToDismiss = true,
  closeOnEscape = true,
  maxQueue = Infinity,
  queueOverflow = 'drop-oldest',
  showProgress = true,
  showTimestamp = true,
  sound = true,
  soundVolume = 0.4,
  elevated = true,
}: GooeyToasterProps) {
  const presetConfig = preset ? animationPresets[preset] : undefined
  const resolvedSpring = spring ?? presetConfig?.spring ?? true
  const resolvedBounce = bounce ?? presetConfig?.bounce

  useEffect(() => {
    setGooeyPosition(position)
  }, [position])

  useEffect(() => {
    setGooeyDir(dir ?? 'ltr')
  }, [dir])

  // Layout effect so the first toast already sees the right theme.
  useLayoutEffect(() => {
    setGooeyTheme(theme)
  }, [theme])

  useEffect(() => {
    setGooeySpring(resolvedSpring)
  }, [resolvedSpring])

  useEffect(() => {
    setGooeyBounce(resolvedBounce)
  }, [resolvedBounce])

  useEffect(() => {
    setGooeySwipeToDismiss(swipeToDismiss)
  }, [swipeToDismiss])

  useEffect(() => {
    setGooeyCloseOnEscape(closeOnEscape)
  }, [closeOnEscape])

  useEffect(() => {
    if (!closeOnEscape) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        const recentId = _getMostRecentActiveId()
        if (recentId != null) {
          gooeyToast.dismiss(recentId)
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [closeOnEscape])

  useEffect(() => {
    setGooeyVisibleToasts(visibleToasts ?? 3)
  }, [visibleToasts])

  useEffect(() => {
    setGooeyMaxQueue(maxQueue)
  }, [maxQueue])

  useEffect(() => {
    setGooeyQueueOverflow(queueOverflow)
  }, [queueOverflow])

  useEffect(() => {
    setGooeyShowProgress(showProgress)
  }, [showProgress])

  useEffect(() => {
    setGooeyCloseButton(closeButton ?? false)
  }, [closeButton])

  useLayoutEffect(() => {
    setGooeyShowTimestamp(showTimestamp)
  }, [showTimestamp])

  useLayoutEffect(() => {
    setGooeySound(sound)
    warmGooeySound(sound)
  }, [sound])

  useLayoutEffect(() => {
    setGooeySoundVolume(soundVolume)
  }, [soundVolume])

  // Detect hover on the Sonner container and broadcast to all GooeyToast instances.
  // Uses Sonner's `data-expanded` attribute (set per-toast <li>) as the hover signal
  // rather than raw mouseenter/mouseleave on the <ol>. This is more reliable because
  // Sonner manages it with onMouseEnter + onMouseMove + onMouseLeave, and it survives
  // <ol> remounts (all toasts dismissed then new ones appear).
  const rootRef = useRef<HTMLDivElement>(null)

  // Swipe axis: Sonner locks the swipe to whichever axis moves first by more
  // than 1px, so a drag that starts a few px downward locks to y and a sideways
  // slide after it never dismisses. Hold back pointermoves on a toast until one
  // axis has moved SWIPE_LOCK_PX; Sonner then sees that move first and the
  // dominant axis wins. Its deltas are measured from pointerdown, so nothing is lost.
  // ponytail: works around Sonner 2.0.7's internal 1px lock; drop if Sonner adds a lock threshold.
  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const starts = new Map<number, { x: number; y: number; held: boolean }>()
    const onDown = (e: PointerEvent) => {
      if ((e.target as Element).closest?.('[data-sonner-toast]')) starts.set(e.pointerId, { x: e.clientX, y: e.clientY, held: true })
    }
    const onMove = (e: PointerEvent) => {
      const s = starts.get(e.pointerId)
      if (!s?.held) return
      if (Math.max(Math.abs(e.clientX - s.x), Math.abs(e.clientY - s.y)) < SWIPE_LOCK_PX) e.stopPropagation()
      else s.held = false
    }
    const onEnd = (e: PointerEvent) => { starts.delete(e.pointerId) }
    root.addEventListener('pointerdown', onDown, true)
    root.addEventListener('pointermove', onMove, true)
    root.addEventListener('pointerup', onEnd, true)
    root.addEventListener('pointercancel', onEnd, true)
    return () => {
      root.removeEventListener('pointerdown', onDown, true)
      root.removeEventListener('pointermove', onMove, true)
      root.removeEventListener('pointerup', onEnd, true)
      root.removeEventListener('pointercancel', onEnd, true)
    }
  }, [])

  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    // Sonner renders a persistent <section>; its <ol data-sonner-toaster> children come and go.
    const section = root.querySelector('section') ?? root
    // Sonner makes its <section> a polite live region. AriaLiveAnnouncer already
    // announces every toast (with the right politeness), so turn Sonner's off or
    // screen readers read each toast twice.
    // ponytail: DOM tweak on Sonner's element; Sonner sets the attribute once on mount
    // and never changes it. Revisit if Sonner adds a prop for this.
    if (section !== root) section.setAttribute('aria-live', 'off')
    const findOl = () => section.querySelector<HTMLElement>('[data-sonner-toaster]')
    let expandObs: MutationObserver | null = null
    let currentOl: HTMLElement | null = null

    const syncFromExpanded = (ol: HTMLElement) => {
      const anyExpanded = ol.querySelector('[data-sonner-toast][data-expanded="true"]') !== null
      setContainerHovered(anyExpanded)
    }

    // "+N" on the front toast of a collapsed deck: how many toasts sit behind it.
    // ponytail: written as a data attribute on Sonner's <li>, CSS shows it; no React state.
    const syncCount = (ol: HTMLElement) => {
      const toasts = ol.querySelectorAll<HTMLElement>('[data-sonner-toast]:not([data-removed="true"])')
      // Collapsed deck: each back layer takes the front toast's width, so the stack
      // narrows evenly toward the back (Sonner's per-layer scale does the rest)
      // instead of a wide card peeking out behind a short pill.
      const blobWidth = (li: Element) => {
        try {
          return li.querySelector<SVGGraphicsElement>('.gooey-blobPath')?.getBBox().width ?? 0
        } catch {
          return 0 // ponytail: jsdom has no getBBox; no deck sizing there
        }
      }
      const front = [...toasts].find((li) => li.dataset.front === 'true')
      // Match the front toast's pill (header), not its expanded card, so the
      // back layers stay heading-sized when the front one opens up.
      const frontPill = Number(front?.querySelector<HTMLElement>('.gooey-wrapper')?.dataset.pillW)
      const frontW = front ? frontPill || blobWidth(front) : 0
      toasts.forEach((li) => {
        const deckW = li !== front && frontW ? `${Math.round(frontW)}px` : ''
        if (li.style.getPropertyValue('--gooey-deck-w') !== deckW) {
          if (deckW) {
            li.style.setProperty('--gooey-deck-w', deckW)
            li.dataset.gooeyDeck = ''
          } else {
            li.style.removeProperty('--gooey-deck-w')
            delete li.dataset.gooeyDeck
          }
        }
        const more = li.dataset.front === 'true' && toasts.length > 1 ? String(toasts.length - 1) : ''
        if ((li.dataset.gooeyMore ?? '') !== more) {
          if (more) {
            li.dataset.gooeyMore = more
            li.style.setProperty('--gooey-more-label', `"+${more}"`)
          } else {
            delete li.dataset.gooeyMore
            li.style.removeProperty('--gooey-more-label')
          }
        }
      })
    }

    const attach = (ol: HTMLElement) => {
      if (ol === currentOl) return
      expandObs?.disconnect()
      currentOl = ol
      // ponytail: blob "d" changes every animation frame while a toast morphs;
      // coalesce to one sync per frame (a handful of getBBox calls).
      let syncRaf = 0
      expandObs = new MutationObserver(() => {
        syncFromExpanded(ol)
        if (syncRaf) return
        syncRaf = requestAnimationFrame(() => {
          syncRaf = 0
          syncCount(ol)
        })
      })
      expandObs.observe(ol, {
        attributes: true,
        attributeFilter: ['data-expanded', 'data-front', 'data-removed', 'd', 'data-pill-w'],
        subtree: true,
        childList: true,
      })
      syncFromExpanded(ol)
      syncCount(ol)
    }

    const el = findOl()
    if (el) attach(el)

    // Re-discover if the <ol> is remounted (e.g. all toasts dismissed then new ones appear).
    // Debounce via rAF to coalesce rapid DOM mutations (e.g. multiple toasts mounting).
    let bodyRafId = 0
    const bodyObs = new MutationObserver(() => {
      if (bodyRafId) return
      bodyRafId = requestAnimationFrame(() => {
        bodyRafId = 0
        const found = findOl()
        if (found) {
          attach(found)
        } else if (currentOl) {
          expandObs?.disconnect()
          currentOl = null
          setContainerHovered(false)
        }
      })
    })
    bodyObs.observe(section, { childList: true })

    return () => {
      if (bodyRafId) cancelAnimationFrame(bodyRafId)
      bodyObs.disconnect()
      expandObs?.disconnect()
      setContainerHovered(false)
    }
  }, [])

  useEffect(() => {
    if (process.env.NODE_ENV !== 'development') return

    const el = document.createElement('div')
    el.setAttribute('data-gooey-toast-css', '')
    el.style.position = 'absolute'
    el.style.width = '0'
    el.style.height = '0'
    el.style.overflow = 'hidden'
    el.style.pointerEvents = 'none'
    document.body.appendChild(el)

    const value = getComputedStyle(el).getPropertyValue('--gooey-toast')
    document.body.removeChild(el)

    if (!value) {
      console.warn(
        '[gooey-toast] Styles not found. Make sure to import the CSS:\n\n' +
        '  import "goey-toast/styles.css";\n'
      )
    }
  }, [])

  return (
    <>
      <div ref={rootRef} style={{ display: 'contents' }} data-gooey-elevated={elevated || undefined}>
      <Toaster
        position={position}
        duration={duration}
        gap={gap}
        offset={offset}
        theme={theme}
        toastOptions={{ unstyled: true, ...toastOptions }}
        expand={expand}
        closeButton={false}
        richColors={richColors}
        visibleToasts={99}
        dir={dir}
      />
      </div>
      <AriaLiveAnnouncer />
    </>
  )
}

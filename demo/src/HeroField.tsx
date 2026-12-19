import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, MouseEvent as ReactMouseEvent, MutableRefObject, ReactNode } from 'react'
import { GooeyToast } from 'goey-toast/internal'
import type { GooeyToastProps } from 'goey-toast/internal'

/*
 * Hero "every corner is live": the real toast component (not a mock) plays in
 * six zones around the centered copy. Each zone runs its own looping script,
 * staggered, and at most MAX_BUSY zones are mid-motion at once (the rest hold
 * a settled toast or sit empty).
 *
 * The toasts are standalone, outside Sonner, with no toastId: they never
 * dismiss anything, never announce and never play sounds (those live in
 * gooeyToast(), which is not called here). Every expand and collapse is the
 * component's own morph, driven by adding or removing a description; the
 * slots only handle arriving, stepping back into a deck and leaving.
 *
 * Decorative: the zones are aria-hidden and the toasts inert. Clicking empty
 * hero space fires one at the nearest zone; hovering a zone pauses it; the
 * whole field pauses off-screen or in a hidden tab. Under reduced motion each
 * zone shows one settled toast. Below 768px only the two center zones play.
 */

type Spec = Pick<GooeyToastProps, 'title' | 'type' | 'phase' | 'description' | 'action' | 'progress' | 'showProgress'> & {
  duration?: number
}
type Item = Spec & { key: number; gone?: boolean }

type ZoneId = 'tl' | 'tc' | 'tr' | 'bl' | 'bc' | 'br'
type Side = 'left' | 'center' | 'right'

interface ZoneApi {
  add: (s: Spec) => number
  set: (key: number, patch: Partial<Item>) => void
  leave: (key: number) => Promise<void>
  sleep: (ms: number) => Promise<void>
  burst: <T>(fn: () => Promise<T>) => Promise<T>
}

const NEVER = 1_000_000_000 // ms: never auto-collapse; the script decides
const MAX_BUSY = 3 // zones mid-motion at once
const MAX_FIRED = 4 // clicked toasts alive at once
const CANCEL = Symbol('cancel')
const noop = () => {}

const pick = <T,>(list: T[], last?: MutableRefObject<number>): T => {
  let i = Math.floor(Math.random() * list.length)
  if (last && list.length > 1 && i === last.current) i = (i + 1) % list.length
  if (last) last.current = i
  return list[i]
}
const rand = (a: number, b: number) => a + Math.random() * (b - a)

// ---------------------------------------------------------------------------
// Scripts: one per zone, looped forever. `burst` marks the moving parts.
// ---------------------------------------------------------------------------

const ERRORS = [
  { title: 'Payment failed', description: 'Card ending 4242 was declined.', fixed: 'Payment went through' },
  { title: 'Upload failed', description: 'cover.png is over the 10 MB limit.', fixed: 'Upload resumed' },
  { title: 'Sync failed', description: 'Could not reach the server.', fixed: 'Back in sync' },
]
const NOTES: { type: Spec['type']; title: string; next?: string }[] = [
  { type: 'default', title: 'Ana mentioned you' },
  { type: 'info', title: 'New version available' },
  { type: 'default', title: '2 new comments', next: '3 new comments' },
  { type: 'info', title: 'Deploy queued', next: 'Deploy building' },
]
const UPLOADS = [
  { n: 3, done: 'report.pdf, notes.md and cover.png are synced.' },
  { n: 5, done: 'All 5 photos are in your library.' },
  { n: 12, done: 'The whole folder is backed up.' },
]
const STACKS: { type: Spec['type']; title: string }[][] = [
  [{ type: 'success', title: 'Export ready' }, { type: 'info', title: 'Invite accepted' }, { type: 'default', title: 'Backup scheduled' }],
  [{ type: 'default', title: 'Ana replied' }, { type: 'default', title: 'Leo replied' }, { type: 'info', title: '3 new replies' }],
  [{ type: 'info', title: 'Build started' }, { type: 'success', title: 'Tests passed' }, { type: 'success', title: 'Deployed' }],
]
const SAVES = [
  { loading: 'Saving changes', title: 'Changes saved', description: 'Synced across every device.' },
  { loading: 'Sending invite', title: 'Invite sent', description: 'maya@studio.dev gets an email in a minute.' },
  { loading: 'Publishing post', title: 'Post published', description: 'It is live on your blog now.' },
]
const WARNINGS = [
  { title: 'Storage 90% full', next: 'Storage 95% full' },
  { title: 'Session ends in 5 min', next: 'Session ends in 4 min' },
  { title: 'Unsaved changes' },
  { title: 'Slow connection' },
]
const FIRED: { type: Spec['type']; title: string }[] = [
  { type: 'success', title: 'Toast fired' },
  { type: 'info', title: 'Fresh out of the oven' },
  { type: 'default', title: 'Pop!' },
  { type: 'warning', title: 'Careful, it is hot' },
  { type: 'success', title: 'Buttered and served' },
  { type: 'error', title: 'Burnt one, sorry' },
]

type Script = (z: ZoneApi, last: MutableRefObject<number>) => Promise<void>

const SCRIPTS: Record<ZoneId, Script> = {
  // Error card with a Retry action; half the time the retry "works" and the
  // same toast updates in place to success as it collapses.
  async tl(z, last) {
    const e = pick(ERRORS, last)
    const k = await z.burst(async () => {
      const k = z.add({ type: 'error', phase: 'error', title: e.title })
      await z.sleep(700)
      z.set(k, { description: e.description, action: { label: 'Retry', onClick: noop } })
      await z.sleep(1000)
      return k
    })
    await z.sleep(rand(2600, 3600))
    await z.burst(async () => {
      if (Math.random() < 0.5) z.set(k, { type: 'success', phase: 'success', title: e.fixed, description: undefined, action: undefined })
      else z.set(k, { description: undefined, action: undefined })
      await z.sleep(rand(1400, 2200))
      await z.leave(k)
    })
    await z.sleep(rand(1000, 2400))
  },

  // Small bell / info pill; some update their title in place.
  async tc(z, last) {
    const n = pick(NOTES, last)
    const k = await z.burst(async () => {
      const k = z.add({ type: n.type, phase: n.type, title: n.title })
      await z.sleep(700)
      return k
    })
    await z.sleep(rand(1800, 2600))
    if (n.next) {
      z.set(k, { title: n.next })
      await z.sleep(rand(1800, 2400))
    }
    await z.burst(() => z.leave(k))
    await z.sleep(rand(1200, 2600))
  },

  // Liquid upload 0 → 100%, then success with a description, collapse, leave.
  async tr(z, last) {
    const u = pick(UPLOADS, last)
    const k = await z.burst(async () => {
      const k = z.add({ type: 'success', phase: 'loading', title: `Uploading ${u.n} files`, progress: 0.04 })
      let p = 0.04
      while (p < 1) {
        await z.sleep(rand(320, 520))
        p = Math.min(1, p + rand(0.12, 0.24))
        z.set(k, { progress: p })
      }
      await z.sleep(450)
      z.set(k, { phase: 'success', title: `${u.n} files uploaded`, progress: undefined, description: u.done })
      await z.sleep(1000)
      return k
    })
    await z.sleep(rand(2400, 3200))
    await z.burst(async () => {
      z.set(k, { description: undefined })
      await z.sleep(1300)
      await z.leave(k)
    })
    await z.sleep(rand(1000, 2200))
  },

  // Three pills stack into a deck ("+2", narrowing toward the back), then
  // leave front first, each one behind stepping forward.
  async bl(z, last) {
    const set = pick(STACKS, last)
    const keys = await z.burst(async () => {
      const keys: number[] = []
      for (const t of set) {
        keys.push(z.add({ type: t.type, phase: t.type, title: t.title }))
        await z.sleep(rand(900, 1200))
      }
      return keys
    })
    await z.sleep(rand(2200, 3000))
    await z.burst(async () => {
      for (const k of keys.reverse()) {
        await z.leave(k)
        await z.sleep(500)
      }
    })
    await z.sleep(rand(1000, 2200))
  },

  // Promise: loading pill, then success morphs into a card whose progress bar
  // runs out; the component collapses itself at the end of the bar.
  async br(z, last) {
    const s = pick(SAVES, last)
    const duration = 4800
    const k = await z.burst(async () => {
      const k = z.add({ type: 'success', phase: 'loading', title: s.loading })
      await z.sleep(rand(1100, 1600))
      z.set(k, { phase: 'success', title: s.title, description: s.description, showProgress: true, duration })
      await z.sleep(1000)
      return k
    })
    await z.sleep(duration - 400)
    await z.burst(async () => {
      await z.sleep(500)
      await z.leave(k)
    })
    await z.sleep(rand(1000, 2200))
  },

  // Warning pill; some tick up in place.
  async bc(z, last) {
    const w = pick(WARNINGS, last)
    const k = await z.burst(async () => {
      const k = z.add({ type: 'warning', phase: 'warning', title: w.title })
      await z.sleep(700)
      return k
    })
    await z.sleep(rand(2000, 2800))
    if (w.next) {
      z.set(k, { title: w.next })
      await z.sleep(rand(1600, 2200))
    }
    await z.burst(() => z.leave(k))
    await z.sleep(rand(1200, 2400))
  },
}

// One settled toast per zone, shown under prefers-reduced-motion.
const STILL: Record<ZoneId, Spec[]> = {
  tl: [{ type: 'error', phase: 'error', title: ERRORS[0].title, description: ERRORS[0].description, action: { label: 'Retry', onClick: noop } }],
  tc: [{ type: 'default', phase: 'default', title: NOTES[0].title }],
  tr: [{ type: 'success', phase: 'loading', title: 'Uploading 3 files', progress: 0.61 }],
  bl: STACKS[0].map((t) => ({ type: t.type, phase: t.type, title: t.title })),
  br: [{ type: 'success', phase: 'success', title: SAVES[0].title, description: SAVES[0].description }],
  bc: [{ type: 'warning', phase: 'warning', title: WARNINGS[0].title }],
}

const ZONES: { id: ZoneId; side: Side; edge: 'top' | 'bottom'; delay: number; invert?: boolean; mobile?: boolean }[] = [
  { id: 'tl', side: 'left', edge: 'top', delay: 300, invert: true },
  { id: 'tc', side: 'center', edge: 'top', delay: 1500, mobile: true },
  { id: 'tr', side: 'right', edge: 'top', delay: 900 },
  { id: 'bl', side: 'left', edge: 'bottom', delay: 2200 },
  { id: 'bc', side: 'center', edge: 'bottom', delay: 3600, mobile: true },
  { id: 'br', side: 'right', edge: 'bottom', delay: 2900 },
]

// ---------------------------------------------------------------------------

function useMedia(query: string) {
  const [match, setMatch] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const mq = window.matchMedia(query)
    const on = () => setMatch(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [query])
  return match
}

interface Shared {
  paused: boolean // off-screen or hidden tab
  busy: number
  fired: number
}

interface ZoneProps {
  id: ZoneId
  side: Side
  edge: 'top' | 'bottom'
  delay: number
  invert?: boolean
  enabled: boolean
  reduced: boolean
  shared: Shared
  register: (id: ZoneId, fire: (() => void) | null) => void
}

function Zone({ id, side, edge, delay, invert, enabled, reduced, shared, register }: ZoneProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [items, setItems] = useState<Item[]>([])
  const hover = useRef(false)
  const epoch = useRef(0)
  const nextKey = useRef(0)
  const last = useRef(-1)

  // The zone API. Sleeps tick only while neither the field nor this zone is
  // paused, and reject once the zone restarts (epoch bump), which unwinds the
  // script and releases its busy slot.
  const api = useMemo<ZoneApi>(() => {
    const sleep = (ms: number) => {
      const mine = epoch.current
      return new Promise<void>((resolve, reject) => {
        let left = ms
        let then = performance.now()
        const tick = () => {
          if (epoch.current !== mine) return reject(CANCEL)
          const now = performance.now()
          if (!shared.paused && !hover.current) left -= now - then
          then = now
          if (left <= 0) resolve()
          else setTimeout(tick, Math.min(left, 120))
        }
        setTimeout(tick, Math.min(ms, 120))
      })
    }
    const set = (key: number, patch: Partial<Item>) => setItems((l) => l.map((i) => (i.key === key ? { ...i, ...patch } : i)))
    return {
      sleep,
      set,
      add(s) {
        const key = ++nextKey.current
        setItems((l) => [...l, { ...s, key }])
        return key
      },
      async leave(key) {
        set(key, { gone: true })
        await sleep(420)
        setItems((l) => l.filter((i) => i.key !== key))
      },
      async burst(fn) {
        while (shared.busy >= MAX_BUSY) await sleep(250)
        shared.busy++
        try {
          return await fn()
        } finally {
          shared.busy--
        }
      },
    }
  }, [shared])

  useEffect(() => {
    if (!enabled || reduced) return
    const script = SCRIPTS[id]
    const restart = epoch // a counter, not a DOM node
    ;(async () => {
      try {
        await api.sleep(delay)
        for (;;) await script(api, last)
      } catch {
        // cancelled
      }
    })()
    return () => {
      restart.current++
      setItems([])
    }
  }, [enabled, reduced, id, delay, api])

  // Clicked toasts: a pill in front of whatever the zone is showing.
  useEffect(() => {
    if (!enabled) return
    register(id, () => {
      if (shared.fired >= MAX_FIRED) return
      shared.fired++
      const t = pick(FIRED)
      const k = api.add({ type: t.type, phase: t.type, title: t.title })
      api
        .sleep(2600)
        .then(() => api.leave(k))
        .catch(noop)
        .finally(() => shared.fired--)
    })
    return () => register(id, null)
  }, [enabled, id, api, register, shared])

  const list: Item[] = reduced ? [...STILL[id].map((s, i) => ({ ...s, key: -1 - i })), ...items] : items
  const n = list.length
  const stacked = n > 1

  // Deck: back layers draw as plain pills at the front toast's width (the
  // library's GooeyToaster does the same for Sonner via --gooey-deck-w), so
  // the per-layer scale narrows the deck toward the back. The front morphs
  // every frame, so follow it with rAF while there is a deck.
  useEffect(() => {
    const el = ref.current
    if (!el) return
    let raf = 0
    const sync = () => {
      const slots = [...el.querySelectorAll<HTMLElement>('.hero-slot')]
      const front = slots.find((s) => s.dataset.depth === '0')
      let w = 0
      try {
        w = front?.querySelector<SVGGraphicsElement>('.gooey-blobPath')?.getBBox().width ?? 0
      } catch {
        // ponytail: jsdom has no getBBox
      }
      for (const s of slots) {
        const v = s !== front && w ? `${Math.round(w)}px` : ''
        if (s.style.getPropertyValue('--gooey-deck-w') !== v) {
          if (v) s.style.setProperty('--gooey-deck-w', v)
          else s.style.removeProperty('--gooey-deck-w')
        }
      }
      if (stacked && !reduced) raf = requestAnimationFrame(sync)
    }
    const t = setTimeout(sync, reduced ? 300 : 0)
    return () => {
      clearTimeout(t)
      cancelAnimationFrame(raf)
    }
  }, [stacked, reduced])

  // One zone shows the opposite theme for contrast. The toast writes its theme
  // as data-theme on its wrapper and the library's CSS keys off it, so flip it
  // right after React writes it (before paint and before the theme view
  // transition captures).
  useLayoutEffect(() => {
    const el = ref.current
    if (!el || !invert) return
    const flip = () => {
      el.querySelectorAll('.gooey-wrapper').forEach((w) => {
        const want = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'
        if (w.getAttribute('data-theme') !== want) w.setAttribute('data-theme', want)
      })
    }
    flip()
    const mo = new MutationObserver(flip)
    mo.observe(el, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-theme'] })
    const root = new MutationObserver(flip)
    root.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => {
      mo.disconnect()
      root.disconnect()
    }
  }, [invert])

  if (!enabled) return null

  return (
    <div
      ref={ref}
      className="hero-zone"
      data-zone={id}
      data-side={side}
      data-edge={edge}
      onMouseEnter={() => (hover.current = true)}
      onMouseLeave={() => (hover.current = false)}
    >
      {list.map((it, i) => {
        const depth = n - 1 - i
        const more = depth === 0 && !it.gone ? n - 1 : 0
        return (
          <div
            key={it.key}
            className="hero-slot"
            data-depth={Math.min(depth, 3)}
            data-gone={it.gone || undefined}
            data-more={more || undefined}
            style={more ? ({ '--gooey-more-label': `"+${more}"` } as CSSProperties) : undefined}
            inert
          >
            <GooeyToast
              title={it.title}
              type={it.type}
              phase={it.phase}
              description={it.description}
              action={it.action}
              progress={it.progress}
              showProgress={!!it.showProgress}
              showTimestamp={false}
              timing={{ displayDuration: it.duration ?? NEVER }}
            />
          </div>
        )
      })}
    </div>
  )
}

export function HeroField({ children }: { children: (fire: () => void) => ReactNode }) {
  const ref = useRef<HTMLElement>(null)
  const reduced = useMedia('(prefers-reduced-motion: reduce)')
  const narrow = useMedia('(max-width: 767px)')
  const [shared] = useState<Shared>(() => ({ paused: true, busy: 0, fired: 0 }))
  const [fires] = useState(() => new Map<ZoneId, () => void>())

  const register = useCallback((id: ZoneId, fire: (() => void) | null) => {
    if (fire) fires.set(id, fire)
    else fires.delete(id)
  }, [fires])

  useEffect(() => {
    const el = ref.current
    if (!el) return
    let visible = false
    const update = () => (shared.paused = !visible || document.hidden)
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      update()
    }, { threshold: 0.1 })
    io.observe(el)
    document.addEventListener('visibilitychange', update)
    return () => {
      io.disconnect()
      document.removeEventListener('visibilitychange', update)
    }
  }, [shared])

  const fireRandom = useCallback(() => {
    const all = [...fires.values()]
    if (all.length) pick(all)()
  }, [fires])

  // Clicking empty hero space fires at the nearest zone.
  const onClick = (e: ReactMouseEvent) => {
    if ((e.target as Element).closest('.hero-copy > *, a, button')) return
    if (window.getSelection()?.toString()) return
    let best: ZoneId | null = null
    let dist = Infinity
    ref.current?.querySelectorAll<HTMLElement>('.hero-zone').forEach((z) => {
      const r = z.getBoundingClientRect()
      const d = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2))
      if (d < dist) {
        dist = d
        best = z.dataset.zone as ZoneId
      }
    })
    if (best) fires.get(best)?.()
  }

  const zone = (z: (typeof ZONES)[number]) => (
    <Zone
      key={z.id}
      {...z}
      enabled={!narrow || !!z.mobile}
      reduced={reduced}
      shared={shared}
      register={register}
    />
  )

  return (
    <section ref={ref} className="hero" onClick={onClick}>
      <div className="hero-band" data-edge="top" aria-hidden="true" data-gooey-elevated>
        {ZONES.filter((z) => z.edge === 'top').map(zone)}
      </div>
      {children(fireRandom)}
      <div className="hero-band" data-edge="bottom" aria-hidden="true" data-gooey-elevated>
        {ZONES.filter((z) => z.edge === 'bottom').map(zone)}
      </div>
    </section>
  )
}

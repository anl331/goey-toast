import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, MouseEvent as ReactMouseEvent, ReactNode } from 'react'
import { GooeyToast } from 'goey-toast/internal'
import type { GooeyToastProps } from 'goey-toast/internal'
import { createNotificationPresets } from 'goey-toast/presets'

/*
 * Hero "every corner is live": real toasts (the library component, not a
 * mock) float on a ring around the centered copy. Each one spawns at a fresh
 * spot (rejection-sampled against the copy and the toasts already alive),
 * tilts a little, drifts gently, plays one scenario and leaves. 2–3 are alive
 * at once, staggered. Scenarios come from a shuffled bag that covers the
 * library's features, so a visitor sees every variation within ~30s.
 *
 * Orientation follows the side: toasts left of the copy grow rightward from
 * their pill, right of it leftward (like a top-right toaster), near the middle
 * they are centered pills. Above the copy they expand downward, below it
 * upward.
 *
 * The toasts are standalone, outside Sonner, with no toastId: they never
 * dismiss anything, announce or play sounds. Decorative: aria-hidden, inert.
 * Clicking empty hero space fires one at that point; hovering a toast pauses
 * it; everything pauses off-screen or in a hidden tab. Reduced motion shows a
 * static scattered composition; phones get fewer, smaller toasts.
 */

type Spec = Pick<GooeyToastProps, 'title' | 'type' | 'phase' | 'description' | 'action' | 'icon' | 'progress' | 'showProgress' | 'showTimestamp'> & {
  duration?: number
}
type Item = Spec & { key: number; gone?: 'dip' | 'swipe' }
type Side = 'left' | 'center' | 'right'
type Vert = 'top' | 'bottom'
type Kind = 'pill' | 'card' | 'stack' | 'tall'

interface Api {
  add: (s: Spec) => number
  set: (key: number, patch: Partial<Item>) => void
  leave: (key: number, exit?: 'dip' | 'swipe') => Promise<void>
  sleep: (ms: number) => Promise<void>
}

interface Scenario {
  name: string
  kind: Kind
  invert?: boolean
  run: (z: Api) => Promise<void>
  still?: Spec[] // the settled frame for reduced motion
}

const NEVER = 1_000_000_000 // ms: never auto-collapse; the script decides
const CANCEL = Symbol('cancel')
const MAX_FIRED = 4
const noop = () => {}
const rand = (a: number, b: number) => a + Math.random() * (b - a)
const pick = <T,>(list: T[]): T => list[Math.floor(Math.random() * list.length)]

// Orb box (the area a toast may grow into) and the estimated toast size per
// kind, used for placement.
const ORB = { w: 360, h: 180 }
const SHADOW = 56 // elevated drop shadow (0 14px 22px, ~46px) plus the orb drift
const SIZE: Record<Kind, { w: number; h: number }> = {
  pill: { w: 250, h: 44 },
  card: { w: 310, h: 170 }, // measured ~304 wide; tallest with description + action
  stack: { w: 260, h: 64 },
  tall: { w: 320, h: 190 }, // notification presets (lists, avatars, buttons)
}

// ---------------------------------------------------------------------------
// Scenarios
// ---------------------------------------------------------------------------

/** Expand with a description (and maybe an action), rest, collapse, leave. */
async function card(z: Api, s: Spec, rest = 3000, exit: 'dip' | 'swipe' = 'dip') {
  const k = z.add({ type: s.type, phase: s.phase, title: s.title, showTimestamp: s.showTimestamp })
  await z.sleep(700)
  z.set(k, { description: s.description, action: s.action })
  await z.sleep(rest)
  z.set(k, { description: undefined, action: undefined })
  await z.sleep(1300)
  await z.leave(k, exit)
}

async function pill(z: Api, s: Spec, rest = 2600, exit: 'dip' | 'swipe' = 'dip') {
  const k = z.add(s)
  await z.sleep(rest)
  await z.leave(k, exit)
}

// Notification presets, built by the library's own preset code. The api here
// only captures what a preset would show; the toast is inert, so its buttons
// never run, and the scenario (not the preset's timer) decides when it closes.
type Captured = Pick<Spec, 'title' | 'type' | 'icon' | 'description'>
type Presets = ReturnType<typeof createNotificationPresets>
function capture(run: (p: Presets) => unknown): Captured {
  let out: Captured = { title: '', type: 'default' }
  const api = { dismiss: noop, update: noop, setTitleQuietly: noop }
  run(createNotificationPresets({ ...api, show: (title, type, o) => ((out = { title, type, icon: o.icon, description: o.description }), 0) }))
  return out
}
function captureUpdate(run: (p: Presets) => unknown): Partial<Captured> {
  let out: Partial<Captured> = {}
  const api = { show: () => 0, dismiss: noop, setTitleQuietly: noop }
  run(createNotificationPresets({ ...api, update: (_id, u) => (out = { title: u.title, type: u.type, icon: u.icon, description: u.description }) }))
  return out
}

/** A preset as a hero card: pill, open, rest, back to the pill, leave. */
async function presetCard(z: Api, c: Captured, rest = 3400) {
  const k = z.add({ title: c.title, type: c.type, phase: c.type, icon: c.icon })
  await z.sleep(700)
  z.set(k, { description: c.description })
  await z.sleep(rest)
  z.set(k, { description: undefined })
  await z.sleep(1300)
  await z.leave(k)
}

function presetScenarios(): Scenario[] {
  const p = (name: string, build: (p: Presets) => unknown, rest?: number): Scenario => ({
    name,
    kind: 'tall',
    run: (z) => presetCard(z, capture(build), rest),
  })
  return [
    p('message', (g) => g.message({ from: pick(['Maya Chen', 'Leo Park', 'Sam Rivera']), text: pick(['Can we push the review to 3:30?', 'Pushed the fix, mind a quick look?', 'Lunch at noon? I found a new ramen spot.']), time: '2m', onReply: noop, onMarkRead: noop })),
    p('call', (g) => g.call({ title: 'Design sync', people: [{ name: 'Ana Ruiz' }, { name: 'Leo Park' }, { name: 'Sam Rivera' }, { name: 'Kim Lee' }], live: new Date(Date.now() - 4 * 60_000), duration: 8000, onJoin: noop, onDecline: noop })),
    p('share', (g) => g.share({ from: 'Ana Ruiz', note: 'Notes are on page 3.', file: { name: 'Q3 report.pdf', size: '2.4 MB', meta: '12 pages' }, onOpen: noop })),
    p('app update', (g) => g.appUpdate({ version: '2.4', notes: ['Faster sync', 'Dark mode', '12 bug fixes'], size: '18 MB', onRestart: noop, onLater: noop })),
    p('permission', (g) => g.permission({ title: 'Turn on notifications', text: 'Get a ping when someone mentions you.', duration: 8000, onAllow: noop, onDeny: noop })),
    p('payment', (g) => g.payment({ amount: 1240, currency: 'USD', from: 'Northwind Studio', receipt: { id: 'INV-2041', method: 'Visa ••4242' } })),
    p('achievement', (g) => g.achievement({ title: '7-day streak', text: 'You wrote every day this week.', badge: 7, days: [true, true, true, true, true, true, true], best: 12 })),
    p('steps', (g) => g.steps({ title: 'Set up workspace', steps: [{ label: 'Create your account', done: true }, { label: 'Invite your team', done: true }, { label: 'Connect a calendar' }, { label: 'Send your first update' }], onStart: noop })),
    {
      name: 'offline to online',
      kind: 'tall',
      run: async (z) => {
        const off = capture((g) => g.connection())
        const k = z.add({ ...off, phase: 'warning' })
        for (const s of [3, 2, 1]) {
          z.set(k, { title: `${off.title} · retry in ${s}s` })
          await z.sleep(1000)
        }
        z.set(k, { title: off.title })
        await z.sleep(700)
        const on = captureUpdate((g) => g.connection.online(0, { synced: 3 }))
        z.set(k, { ...on, phase: 'success' })
        await z.sleep(3000)
        z.set(k, { description: undefined })
        await z.sleep(1300)
        await z.leave(k)
      },
    },
  ]
}

const SCENARIOS: Scenario[] = [
  {
    name: 'success pill',
    kind: 'pill',
    run: (z) => pill(z, { type: 'success', phase: 'success', title: pick(['Saved', 'Link copied', 'Settings updated']) }),
  },
  {
    name: 'error card',
    kind: 'card',
    run: (z) =>
      card(z, pick([
        { type: 'error', phase: 'error', title: 'Payment failed', description: 'Card ending 4242 was declined.' },
        { type: 'error', phase: 'error', title: 'Upload failed', description: 'cover.png is over the 10 MB limit.' },
      ])),
    still: [{ type: 'error', phase: 'error', title: 'Payment failed', description: 'Card ending 4242 was declined.' }],
  },
  {
    name: 'warning pill',
    kind: 'pill',
    run: async (z) => {
      const k = z.add({ type: 'warning', phase: 'warning', title: 'Storage 90% full' })
      await z.sleep(2000)
      z.set(k, { title: 'Storage 95% full' })
      await z.sleep(1800)
      await z.leave(k)
    },
    still: [{ type: 'warning', phase: 'warning', title: 'Storage 90% full' }],
  },
  {
    name: 'action card',
    kind: 'card',
    run: (z) =>
      card(z, pick([
        { type: 'info', phase: 'info', title: 'Message archived', description: 'Moved to Archive.', action: { label: 'Undo', onClick: noop } },
        { type: 'error', phase: 'error', title: 'Sync failed', description: 'Could not reach the server.', action: { label: 'Retry', onClick: noop } },
      ]), 3200),
  },
  {
    name: 'bell pill with timestamp',
    kind: 'pill',
    run: (z) => pill(z, { type: 'default', phase: 'default', title: pick(['Ana mentioned you', 'Leo replied']), showTimestamp: true }, 3000),
    still: [{ type: 'default', phase: 'default', title: 'Ana mentioned you' }],
  },
  {
    name: 'promise success',
    kind: 'pill',
    run: async (z) => {
      const k = z.add({ type: 'success', phase: 'loading', title: 'Saving changes' })
      await z.sleep(rand(1200, 1700))
      z.set(k, { phase: 'success', title: 'Changes saved' })
      await z.sleep(2200)
      await z.leave(k)
    },
  },
  {
    name: 'promise error',
    kind: 'card',
    run: async (z) => {
      const k = z.add({ type: 'error', phase: 'loading', title: 'Connecting' })
      await z.sleep(rand(1200, 1700))
      z.set(k, { phase: 'error', title: 'Connection lost', description: 'Check your network and try again.' })
      await z.sleep(3000)
      z.set(k, { description: undefined })
      await z.sleep(1300)
      await z.leave(k)
    },
  },
  {
    name: 'liquid upload',
    kind: 'card',
    run: async (z) => {
      const n = pick([3, 5, 12])
      const k = z.add({ type: 'success', phase: 'loading', title: `Uploading ${n} files`, progress: 0.04 })
      let p = 0.04
      while (p < 1) {
        await z.sleep(rand(320, 520))
        p = Math.min(1, p + rand(0.12, 0.24))
        z.set(k, { progress: p })
      }
      await z.sleep(450)
      z.set(k, { phase: 'success', title: `${n} files uploaded`, progress: undefined, description: 'Everything is synced.' })
      await z.sleep(2600)
      z.set(k, { description: undefined })
      await z.sleep(1300)
      await z.leave(k)
    },
    still: [{ type: 'success', phase: 'loading', title: 'Uploading 3 files', progress: 0.61 }],
  },
  {
    name: 'title update',
    kind: 'pill',
    run: async (z) => {
      const k = z.add({ type: 'default', phase: 'default', title: '2 new comments' })
      await z.sleep(1700)
      z.set(k, { title: '3 new comments' })
      await z.sleep(1500)
      z.set(k, { title: '4 new comments' })
      await z.sleep(1800)
      await z.leave(k)
    },
  },
  {
    name: 'type update',
    kind: 'pill',
    run: async (z) => {
      const k = z.add({ type: 'info', phase: 'info', title: 'Deploy queued' })
      await z.sleep(1600)
      z.set(k, { phase: 'loading', title: 'Deploying' })
      await z.sleep(1600)
      z.set(k, { type: 'success', phase: 'success', title: 'Deployed' })
      await z.sleep(2000)
      await z.leave(k)
    },
  },
  {
    name: 'stack',
    kind: 'stack',
    run: async (z) => {
      const set = pick([
        [{ type: 'success', title: 'Export ready' }, { type: 'info', title: 'Invite accepted' }, { type: 'default', title: 'Backup scheduled' }],
        [{ type: 'info', title: 'Build started' }, { type: 'success', title: 'Tests passed' }, { type: 'success', title: 'Deployed' }],
      ] as const)
      const keys: number[] = []
      for (const t of set) {
        keys.push(z.add({ type: t.type, phase: t.type, title: t.title }))
        await z.sleep(rand(900, 1200))
      }
      await z.sleep(2400)
      for (const k of keys.reverse()) {
        await z.leave(k)
        await z.sleep(450)
      }
    },
    still: [
      { type: 'success', phase: 'success', title: 'Export ready' },
      { type: 'info', phase: 'info', title: 'Invite accepted' },
      { type: 'default', phase: 'default', title: 'Backup scheduled' },
    ],
  },
  {
    name: 'inverted card',
    kind: 'card',
    invert: true,
    run: (z) => card(z, { type: 'success', phase: 'success', title: 'Invite sent', description: 'maya@studio.dev gets an email shortly.' }),
    still: [{ type: 'success', phase: 'success', title: 'Invite sent', description: 'maya@studio.dev gets an email shortly.' }],
  },
  {
    name: 'timestamp card',
    kind: 'card',
    run: (z) => card(z, { type: 'info', phase: 'info', title: 'Standup in 10 min', description: 'Design review, room 4.', showTimestamp: true }),
  },
  {
    name: 'swipe exit',
    kind: 'pill',
    run: (z) => pill(z, { type: 'success', phase: 'success', title: pick(['Archived', 'Marked as read']) }, 2200, 'swipe'),
  },
  {
    name: 'progress card',
    kind: 'card',
    run: async (z) => {
      const duration = 4800
      const k = z.add({ type: 'success', phase: 'success', title: 'Changes saved' })
      await z.sleep(700)
      z.set(k, { description: 'Synced across every device.', showProgress: true, duration })
      await z.sleep(duration + 1300) // it collapses itself when the bar runs out; leave once it is a pill
      await z.leave(k)
    },
  },
  ...presetScenarios(),
]

const FIRED: Spec[] = [
  { type: 'success', phase: 'success', title: 'Toast fired' },
  { type: 'info', phase: 'info', title: 'Fresh out of the oven' },
  { type: 'default', phase: 'default', title: 'Pop!' },
  { type: 'warning', phase: 'warning', title: 'Careful, it is hot' },
  { type: 'success', phase: 'success', title: 'Buttered and served' },
  { type: 'error', phase: 'error', title: 'Burnt one, sorry' },
]
const firedScenario = (): Scenario => {
  const s = pick(FIRED)
  return { name: 'fired', kind: 'pill', run: (z) => pill(z, s, 2400) }
}

// A shuffled bag: every scenario once per round, no repeat across rounds.
function makeBag() {
  let bag: Scenario[] = []
  let last: Scenario | null = null
  return () => {
    if (!bag.length) {
      bag = [...SCENARIOS].sort(() => Math.random() - 0.5)
      if (bag[0] === last) bag.push(bag.shift()!)
    }
    const s = bag.shift()!
    last = s
    return s
  }
}

// ---------------------------------------------------------------------------
// Placement
// ---------------------------------------------------------------------------

interface Box {
  l: number
  t: number
  r: number
  b: number
}
interface Spot {
  x: number
  y: number
  side: Side
  vert: Vert
  box: Box
  scale: number
}
const hit = (a: Box, b: Box, pad: number) => a.l < b.r + pad && a.r > b.l - pad && a.t < b.b + pad && a.b > b.t - pad

function spotAt(x: number, y: number, kind: Kind, field: { w: number; h: number }, copy: Box, scale: number): Spot {
  const { w, h } = { w: SIZE[kind].w * scale, h: SIZE[kind].h * scale }
  const side: Side = Math.abs(x - field.w / 2) < field.w * 0.08 ? 'center' : x < field.w / 2 ? 'left' : 'right'
  const vert: Vert = y < (copy.t + copy.b) / 2 ? 'top' : 'bottom'
  const l = side === 'left' ? x : side === 'right' ? x - w : x - w / 2
  const t = vert === 'top' ? y : y - h
  return { x, y, side, vert, box: { l, t, r: l + w, b: t + h }, scale }
}

// Cards may shrink a little to fit a smaller first screen (never below 0.75,
// so the text stays readable); pills keep their size.
const fitScales = (kind: Kind, base: number) => (kind === 'pill' || kind === 'stack' ? [base] : [base, base * 0.9, base * 0.8].map((s) => Math.max(0.75, s)))

/** A free spot: inside the first screen, clear of every copy part and of the live toasts. */
function sample(kind: Kind, field: { w: number; h: number }, copy: Box, parts: Box[], taken: Box[], base: number): Spot | null {
  for (const scale of fitScales(kind, base)) {
    for (let i = 0; i < 300; i++) { // free space can be a thin band on small screens
      const s = spotAt(rand(12, field.w - 12), rand(0, field.h), kind, field, copy, scale)
      if (s.side === 'center' && kind !== 'pill') continue
      if (s.box.l < 12 || s.box.r > field.w - 12 || s.box.t < 40 || s.box.b > field.h - 4) continue
      if (parts.some((p) => hit(s.box, p, 24))) continue
      if (taken.some((b) => hit(s.box, b, 18))) continue
      return s
    }
  }
  return null
}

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
  paused: boolean

}

interface OrbData {
  id: number
  scenario: Scenario
  spot: Spot
  rot: number
  drift: number
  still?: boolean
  fired?: boolean
}

function Orb({ o, shared, onDone }: { o: OrbData; shared: Shared; onDone: (o: OrbData) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const [items, setItems] = useState<Item[]>(() =>
    o.still ? (o.scenario.still ?? []).map((s, i) => ({ ...s, key: -1 - i })) : [],
  )
  const hover = useRef(false)
  const epoch = useRef(0)
  const nextKey = useRef(0)

  const api = useMemo<Api>(() => {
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
      async leave(key, exit = 'dip') {
        set(key, { gone: exit })
        await sleep(exit === 'swipe' ? 420 : 380)
        setItems((l) => l.filter((i) => i.key !== key))
      },
    }
  }, [shared])

  useEffect(() => {
    if (o.still) return
    const restart = epoch // a counter, not a DOM node
    o.scenario.run(api).then(() => onDone(o), noop)
    return () => {
      restart.current++
      setItems([])
    }
  }, [o, api, onDone])

  const n = items.length
  const stacked = n > 1

  // Deck: back layers draw as plain pills at the front toast's width (the
  // library's GooeyToaster does the same for Sonner via --gooey-deck-w).
  useEffect(() => {
    const el = ref.current
    if (!el) return
    let raf = 0
    const sync = () => {
      const slots = [...el.querySelectorAll<HTMLElement>('.hero-slot')]
      const front = slots.find((s) => s.dataset.depth === '0')
      // The front toast's pill (header) width, as GooeyToaster uses: back
      // layers stay heading-sized when the front one opens into a card.
      const w = Number(front?.querySelector<HTMLElement>('.gooey-wrapper')?.dataset.pillW) || 0
      for (const s of slots) {
        const v = s !== front && w ? `${Math.round(w)}px` : ''
        if (s.style.getPropertyValue('--gooey-deck-w') !== v) {
          if (v) s.style.setProperty('--gooey-deck-w', v)
          else s.style.removeProperty('--gooey-deck-w')
        }
      }
      if (stacked && !o.still) raf = requestAnimationFrame(sync)
    }
    const t = setTimeout(sync, o.still ? 300 : 0)
    return () => {
      clearTimeout(t)
      cancelAnimationFrame(raf)
    }
  }, [stacked, o.still])

  const { spot } = o
  const left = spot.side === 'left' ? spot.x : spot.side === 'right' ? spot.x - ORB.w : spot.x - ORB.w / 2
  const top = spot.vert === 'top' ? spot.y : spot.y - ORB.h
  return (
    <div
      ref={ref}
      className="hero-orb"
      data-side={spot.side}
      data-vert={spot.vert}
      data-invert={o.scenario.invert || undefined}
      // Scaled about its anchor, so the box sample() checked is the one drawn.
      style={{ left, top, scale: spot.scale, transformOrigin: `${spot.side === 'left' ? 0 : spot.side === 'right' ? '100%' : '50%'} ${spot.vert === 'top' ? 0 : '100%'}`, '--rot': `${o.rot}deg`, '--drift': `${o.drift}s` } as CSSProperties}
      onMouseEnter={() => (hover.current = true)}
      onMouseLeave={() => (hover.current = false)}
    >
      {items.map((it, i) => {
        const depth = n - 1 - i
        const more = depth === 0 && !it.gone ? n - 1 : 0
        return (
          <div
            key={it.key}
            className="hero-slot"
            data-depth={Math.min(depth, 3)}
            data-gone={it.gone}
            data-more={more || undefined}
            style={more ? ({ '--gooey-more-label': `"+${more}"` } as CSSProperties) : undefined}
          >
            <div inert>
              <GooeyToast
                title={it.title}
                type={it.type}
                phase={it.phase}
                description={it.description}
                action={it.action}
                icon={it.icon}
                progress={it.progress}
                showProgress={!!it.showProgress}
                showTimestamp={!!it.showTimestamp}
                timing={{ displayDuration: it.duration ?? NEVER }}
              />
            </div>
          </div>
        )
      })}
    </div>
  )
}


const STILL_SET = ['error card', 'liquid upload', 'stack', 'inverted card', 'warning pill', 'bell pill with timestamp']

export function HeroField({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLElement>(null)
  const reduced = useMedia('(prefers-reduced-motion: reduce)')
  const narrow = useMedia('(max-width: 767px)')
  const tablet = useMedia('(max-width: 1199px)')
  const [shared] = useState<Shared>(() => ({ paused: true }))
  const [orbs, setOrbs] = useState<OrbData[]>([])
  const [bag] = useState(makeBag)
  const nextId = useRef(0)

  // Field geometry, relative to the hero.
  const measure = useCallback(() => {
    const hero = ref.current
    // The copy's visible content, not its 720px column.
    const parts = hero ? [...hero.querySelectorAll('.hero-pill, .hero-title > span[aria-hidden], .hero-lede, .hero-actions > *, .hero-meta > *')] : []
    if (!hero || !parts.length) return null
    const h = hero.getBoundingClientRect()
    // Text bounds for the lede (a full-width block); the element box for the rest.
    const rs = parts.map((p) => {
      if (!p.matches('.hero-lede')) return p.getBoundingClientRect()
      const range = document.createRange()
      range.selectNodeContents(p)
      return range.getBoundingClientRect()
    })
    const c = {
      left: Math.min(...rs.map((r) => r.left)),
      top: Math.min(...rs.map((r) => r.top)),
      right: Math.max(...rs.map((r) => r.right)),
      bottom: Math.max(...rs.map((r) => r.bottom)),
    }
    return {
      // Toasts may hang a little below the hero, but never below the first
      // screen: at scroll 0 the whole grown card and its shadow stay visible.
      field: { w: h.width, h: Math.min(h.height + 40, window.innerHeight - (h.top + window.scrollY) - SHADOW) },
      copy: { l: c.left - h.left, t: c.top - h.top, r: c.right - h.left, b: c.bottom - h.top },
      // Each part on its own, so cards can sit beside the narrower rows.
      parts: rs.map((r) => ({ l: r.left - h.left, t: r.top - h.top, r: r.right - h.left, b: r.bottom - h.top })),
    }
  }, [])
  const scale = narrow ? 0.85 : 1

  // Mirror of the live list, so back-to-back spawns see each other.
  const live = useRef<OrbData[]>([])
  useEffect(() => {
    live.current = orbs
  }, [orbs])

  const spawn = useCallback(
    (scenario?: Scenario, at?: { x: number; y: number }, still = false) => {
      const g = measure()
      if (!g) return false
      if ((at || scenario?.name === 'fired') && live.current.filter((o) => o.fired).length >= MAX_FIRED) return false
      let s = scenario
      let spot: Spot | null = null
      if (at) {
        s = s ?? firedScenario()
        spot = spotAt(at.x, Math.max(at.y, 40), s.kind, g.field, g.copy, scale) // keep shadows clear of the nav
        const over = spot.box.b - (g.field.h - 4) // and the fully grown card on screen
        if (over > 0) spot = { ...spot, y: spot.y - over, box: { ...spot.box, t: spot.box.t - over, b: spot.box.b - over } }
      } else {
        const taken = live.current.map((o) => o.spot.box)
        for (let i = 0; i < 3 && !spot; i++) {
          s = scenario ?? bag()
          spot = sample(s.kind, g.field, g.copy, g.parts, taken, scale)
        }
      }
      if (!spot || !s) return false
      const o: OrbData = { id: ++nextId.current, scenario: s, spot, rot: rand(-3, 3), drift: rand(6, 10), still, fired: s.name === 'fired' }
      live.current = [...live.current, o]
      setOrbs((list) => [...list, o])
      return true
    },
    [measure, bag, scale],
  )


  const onDone = useCallback(
    (o: OrbData) => {
      live.current = live.current.filter((x) => x.id !== o.id)
      setOrbs((list) => list.filter((x) => x.id !== o.id))
    },
    [],
  )

  // Pause off-screen or in a hidden tab (scripts and drift).
  useEffect(() => {
    const el = ref.current
    if (!el) return
    let visible = false
    const update = () => {
      shared.paused = !visible || document.hidden
      el.toggleAttribute('data-paused', shared.paused)
    }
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

  // Keep 3–5 alive (2–3 on phones), staggered. Reduced motion: one static,
  // scattered composition.
  useEffect(() => {
    if (reduced) {
      const t = setTimeout(() => {
        for (const name of STILL_SET.slice(0, narrow ? 3 : 6)) spawn(SCENARIOS.find((s) => s.name === name), undefined, true)
      }, 50)
      return () => {
        clearTimeout(t)
        live.current = []
        setOrbs([])
      }
    }
    let dead = false
    // ponytail: a fixed budget per screen size keeps the hero light (each toast
    // paints a layered SVG drop-shadow): 2-3 desktop, 2 tablet, 1-2 phone.
    const budget = () => (narrow ? 1 + Math.round(Math.random()) : tablet ? 2 : 2 + Math.round(Math.random()))
    let target = budget()
    let timer = 0
    let wait = 300
    const tick = () => {
      if (dead) return
      if (!shared.paused) {
        wait -= 250
        if (wait <= 0) {
          if (live.current.filter((o) => !o.fired).length < target) spawn()
          target = budget()
          wait = rand(1400, 2600)
        }
      }
      timer = window.setTimeout(tick, 250)
    }
    tick()
    return () => {
      dead = true
      clearTimeout(timer)
      live.current = []
      setOrbs([]) // start fresh when motion or layout mode changes
    }
  }, [reduced, narrow, tablet, spawn, shared])

  // One field-wide observer flips data-theme on the wrappers of inverted
  // toasts (the library's dark/light CSS keys off that attribute).
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const flip = () => {
      const want = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'
      el.querySelectorAll('.hero-orb[data-invert] .gooey-wrapper').forEach((w) => {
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
  }, [])

  // Clicking empty hero space fires a toast right there.
  const onClick = (e: ReactMouseEvent) => {
    if ((e.target as Element).closest('.hero-copy > *, a, button')) return
    if (window.getSelection()?.toString()) return
    const hero = ref.current
    if (!hero) return
    const r = hero.getBoundingClientRect()
    if (spawn(undefined, { x: e.clientX - r.left, y: e.clientY - r.top })) hero.setAttribute('data-clicked', '')
  }

  return (
    <section ref={ref} className="hero" onClick={onClick}>
      {children}
      <div className="hero-field" aria-hidden="true" data-gooey-elevated>
        {orbs.map((o) => (
          <Orb key={o.id} o={o} shared={shared} onDone={onDone} />
        ))}
      </div>
    </section>
  )
}

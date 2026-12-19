import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import type {
  GooeyToastOptions,
  GooeyToastType,
  GooeyToastUpdateOptions,
  GooeyPresetBaseOptions,
  GooeyPresetPerson,
  GooeyMessageOptions,
  GooeyCallOptions,
  GooeyShareOptions,
  GooeyConnectionOptions,
  GooeyConnectionOnlineOptions,
  GooeyAppUpdateOptions,
  GooeyPermissionOptions,
  GooeyPaymentOptions,
  GooeyAchievementOptions,
  GooeyStepsOptions,
} from '../types'

type Id = string | number

/** What the presets need from gooeyToast; passed in to avoid an import cycle. */
export interface PresetApi {
  show: (title: string, type: GooeyToastType, options: GooeyToastOptions) => Id
  dismiss: (id: Id) => void
  update: (id: Id, options: GooeyToastUpdateOptions) => void
  /** update() without the screen reader announcement (for countdowns). */
  updateQuietly: (id: Id, options: GooeyToastUpdateOptions) => void
}

// Stays open until a button, swipe or dismiss() closes it.
const STAY_OPEN = Infinity

const newId = () => Math.random().toString(36).slice(2)

// ---------------------------------------------------------------------------
// Small parts
// ---------------------------------------------------------------------------

const AVATAR_COLORS = ['#0F766E', '#B45309', '#7C3AED', '#2563EB', '#BE185D']

function initials(name: string) {
  return name.trim().split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase()
}

function avatarColor(name: string) {
  let h = 0
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) | 0
  return AVATAR_COLORS[Math.abs(h) % AVATAR_COLORS.length]
}

export function Avatar({ name, src }: { name: string; src?: string }) {
  // Initials never contain "/", "." or ":"; URLs and data URIs do.
  if (src && /[/.:]/.test(src)) return <img className="gooey-avatar" src={src} alt={name} />
  return (
    <span className="gooey-avatar" role="img" aria-label={name} style={{ background: avatarColor(name) }}>
      {(src || initials(name)).slice(0, 2)}
    </span>
  )
}

type Variant = 'primary' | 'ghost' | 'success' | 'danger'

function Button({ variant, onClick, children, wide }: { variant: Variant; onClick: () => void; children: ReactNode; wide?: boolean }) {
  return (
    <button
      type="button"
      className={`gooey-actionButton gooey-presetButton gooey-presetButton-${variant}${wide ? ' gooey-presetButton-wide' : ''}`}
      onClick={onClick}
    >
      {children}
    </button>
  )
}

type DotTone = 'muted' | 'success' | 'info' | 'purple' | 'gold'

function Dot({ tone, children }: { tone: DotTone; children: ReactNode }) {
  return <span className={`gooey-presetDot gooey-presetDot-${tone}`} aria-hidden>{children}</span>
}

const svg = { xmlns: 'http://www.w3.org/2000/svg', fill: 'none', stroke: '#fff', strokeLinecap: 'round', strokeLinejoin: 'round' } as const

const WifiIcon = ({ off }: { off?: boolean }) => (
  <svg {...svg} width="12" height="12" viewBox="0 0 12 12" strokeWidth="1.3">
    <path d="M1.8 4.8A6 6 0 0 1 10.2 4.8M3.6 6.9A3.4 3.4 0 0 1 8.4 6.9" />
    <circle cx="6" cy="9.2" r="1.1" fill="#fff" stroke="none" />
    {off && <path d="M2 1.8L10 10.2" />}
  </svg>
)
const ArrowUpIcon = () => (
  <svg {...svg} width="10" height="10" viewBox="0 0 10 10" strokeWidth="1.6"><path d="M5 8.5V2.5M2.5 4.8L5 2.3L7.5 4.8" /></svg>
)
const BellIcon = () => (
  <svg xmlns={svg.xmlns} width="12" height="12" viewBox="0 0 12 12" fill="#fff">
    <path d="M6 1.4C4.1 1.4 3 2.8 3 4.6V7L2 8.6H10L9 7V4.6C9 2.8 7.9 1.4 6 1.4Z" />
    <path d="M4.8 9.6A1.3 1.3 0 0 0 7.2 9.6Z" />
  </svg>
)
const FlameIcon = () => (
  <svg xmlns={svg.xmlns} width="10" height="12" viewBox="0 0 10 12" fill="#fff">
    <path d="M5 0.8C5.6 3 8.6 4.4 8.6 7.6A3.6 3.6 0 0 1 1.4 7.6C1.4 5.8 2.6 4.8 3.2 3.8C3.6 5 4.2 5.4 4.8 5.6C4.4 4 4.4 2.4 5 0.8Z" />
  </svg>
)
const ChecklistIcon = () => (
  <svg {...svg} width="12" height="12" viewBox="0 0 12 12" strokeWidth="1.3"><path d="M1.8 3.2L2.8 4.2L4.4 2.4M6 3.4H10.2M1.8 7.8L2.8 8.8L4.4 7M6 8H10.2" /></svg>
)
const CheckIcon = () => (
  <svg {...svg} width="8" height="8" viewBox="0 0 8 8" strokeWidth="1.4"><path d="M1.6 4.2L3.2 5.8L6.4 2.4" /></svg>
)
const CameraIcon = () => (
  <svg xmlns={svg.xmlns} width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden>
    <rect x="1.5" y="3.5" width="7.5" height="7" rx="1.6" />
    <path d="M9.6 6.2L12.5 4.4V9.6L9.6 7.8Z" />
  </svg>
)

function formatElapsed(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/** role="timer" is not a live region, so the ticking is never read out. */
export function LiveTimer({ since }: { since: Date }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])
  return (
    <span className="gooey-presetLive gooey-presetMono" role="timer">
      <span className="gooey-presetLiveDot" aria-hidden />
      live {formatElapsed(now - since.getTime())}
    </span>
  )
}

// ---------------------------------------------------------------------------
// Bodies (the toast description)
// ---------------------------------------------------------------------------

type Done = (fn?: () => void) => () => void

export function MessageBody({ o, done }: { o: GooeyMessageOptions; done: Done }) {
  return (
    <div className="gooey-preset">
      <div className="gooey-presetRow gooey-presetRow-top">
        <p className="gooey-presetText gooey-presetClamp">{o.text}</p>
        {o.time && <span className="gooey-presetMono gooey-presetMuted">{o.time}</span>}
      </div>
      {(o.onReply || o.onMarkRead) && (
        <div className="gooey-presetButtons">
          {o.onReply && <Button variant="primary" onClick={done(o.onReply)}>Reply</Button>}
          {o.onMarkRead && <Button variant="ghost" onClick={done(o.onMarkRead)}>Mark read</Button>}
        </div>
      )}
    </div>
  )
}

function callSubtitle(people: GooeyPresetPerson[]) {
  const first = people.map(p => p.name.split(/\s+/)[0])
  if (first.length === 0) return ''
  if (first.length === 1) return `${first[0]} is in`
  if (first.length === 2) return `${first[0]} and ${first[1]} are in`
  const rest = first.length - 2
  return `${first[0]}, ${first[1]} and ${rest} other${rest === 1 ? '' : 's'} are in`
}

export function AvatarStack({ people }: { people: GooeyPresetPerson[] }) {
  // Three faces fit; past that, two faces and a "+N" chip.
  const shown = people.length > 3 ? people.slice(0, 2) : people
  const extra = people.length - shown.length
  return (
    <span className="gooey-avatarStack">
      {shown.map((p, i) => <Avatar key={i} name={p.name} src={p.avatar} />)}
      {extra > 0 && <span className="gooey-avatar gooey-avatarMore" role="img" aria-label={`and ${extra} more`}>+{extra}</span>}
    </span>
  )
}

export function CallBody({ o, done }: { o: GooeyCallOptions; done: Done }) {
  return (
    <div className="gooey-preset">
      <div className="gooey-presetRow">
        <p className="gooey-presetText">{o.subtitle ?? callSubtitle(o.people)}</p>
        {o.live && <LiveTimer since={o.live} />}
      </div>
      <div className="gooey-presetButtons">
        <Button variant="success" onClick={done(o.onJoin)}><CameraIcon />Join</Button>
        {o.onDecline && <Button variant="danger" onClick={done(o.onDecline)}>Decline</Button>}
      </div>
    </div>
  )
}

export function ShareBody({ o, done }: { o: GooeyShareOptions; done: Done }) {
  const kind = (o.file.kind ?? o.file.name.split('.').pop() ?? '').slice(0, 4).toUpperCase()
  const meta = [o.file.size, o.file.meta].filter(Boolean).join(' · ')
  return (
    <div className="gooey-preset">
      {o.note && <p className="gooey-presetText">{o.note}</p>}
      <div className="gooey-fileChip">
        <span className={`gooey-fileKind${kind === 'PDF' ? ' gooey-fileKind-pdf' : ''}`} aria-hidden>{kind}</span>
        <span className="gooey-fileInfo">
          <span className="gooey-fileName">{o.file.name}</span>
          {meta && <span className="gooey-presetMono gooey-presetMuted gooey-presetSmall">{meta}</span>}
        </span>
        <Button variant="primary" onClick={done(o.onOpen)}>Open</Button>
      </div>
    </div>
  )
}

export function OnlineBody({ synced }: { synced?: number | string }) {
  const line = typeof synced === 'number'
    ? `${synced} offline change${synced === 1 ? '' : 's'} synced`
    : synced ?? "You're connected again."
  return (
    <div className="gooey-preset">
      <div className="gooey-presetRow">
        <p className="gooey-presetText">{line}</p>
        {synced !== undefined && <span className="gooey-presetMono gooey-presetSuccess">✓ saved</span>}
      </div>
    </div>
  )
}

export function AppUpdateBody({ o, done }: { o: GooeyAppUpdateOptions; done: Done }) {
  return (
    <div className="gooey-preset">
      <ul className="gooey-presetList">
        {o.notes.map((n, i) => <li key={i}>{n}</li>)}
      </ul>
      {/* Own line, not in the button row: a sentence-long detail would overflow it */}
      {o.detail && <p className="gooey-presetMono gooey-presetMuted gooey-presetDetail">{o.detail}</p>}
      <div className="gooey-presetButtons">
        <Button variant="primary" onClick={done(o.onRestart)}>Restart now</Button>
        {o.onLater && <Button variant="ghost" onClick={done(o.onLater)}>Later</Button>}
      </div>
    </div>
  )
}

export function PermissionBody({ o, done }: { o: GooeyPermissionOptions; done: Done }) {
  return (
    <div className="gooey-preset">
      <p className="gooey-presetText">{o.text}</p>
      <div className="gooey-presetButtons">
        <Button variant="primary" wide onClick={done(o.onAllow)}>{o.allowLabel ?? 'Allow'}</Button>
        <Button variant="ghost" wide onClick={done(o.onDeny)}>{o.denyLabel ?? 'Not now'}</Button>
      </div>
    </div>
  )
}

function splitAmount(amount: number | string, currency = 'USD') {
  if (typeof amount === 'number') {
    const parts = new Intl.NumberFormat(undefined, { style: 'currency', currency }).formatToParts(amount)
    const dec = parts.findIndex(p => p.type === 'decimal')
    const join = (ps: Intl.NumberFormatPart[]) => ps.map(p => p.value).join('')
    return {
      main: join(dec < 0 ? parts : parts.slice(0, dec)),
      cents: dec < 0 ? '' : join(parts.slice(dec)),
      symbol: parts.find(p => p.type === 'currency')?.value ?? '$',
    }
  }
  const m = /^(.*?)([.,]\d{1,2})$/.exec(amount)
  return { main: m ? m[1] : amount, cents: m ? m[2] : '', symbol: /[^\d\s.,+-]/.exec(amount)?.[0] ?? '$' }
}

export function PaymentBody({ o, done }: { o: GooeyPaymentOptions; done: Done }) {
  const { main, cents } = splitAmount(o.amount, o.currency)
  const r = o.receipt
  const label = <>{r?.label ?? 'Receipt'} <span aria-hidden>→</span></>
  return (
    <div className="gooey-preset">
      <div className="gooey-amount">{main}<span className="gooey-presetMuted">{cents}</span></div>
      {o.from && <p className="gooey-presetText">from {o.from}</p>}
      {r && (
        <div className="gooey-presetRow gooey-receipt">
          <span className="gooey-presetMono gooey-presetMuted">{[r.id, r.method].filter(Boolean).join(' · ')}</span>
          {r.href
            ? <a className="gooey-presetLink gooey-presetMono" href={r.href} target="_blank" rel="noopener noreferrer" onClick={r.onClick}>{label}</a>
            : r.onClick && <button type="button" className="gooey-presetLink gooey-presetMono" onClick={done(r.onClick)}>{label}</button>}
        </div>
      )}
    </div>
  )
}

// Confetti shoots up from behind the card's top edge in the "shoulder" (the
// body's top edge beside the title tab, a third of the way from the tab to the
// far edge), then rains down in front of the card. Each piece is drawn twice
// with the same flight: a back copy clipped to the space above the shoulder
// line (so it seems to come from behind the card) that hides at the peak, and
// a front copy that takes over at the peak and falls over the card.
// A piece peaks at (jx * dir, jy), then falls by `fall` while drifting on,
// spinning to r deg and fading. dir is +1 with the tab on the left, -1 mirrored.
type Piece = [jx: number, jy: number, fall: number, r: number, slot: number, kind: 'dot' | 'bar' | 'squiggle', delay: number]
// Palette slot 1-5 per piece; the colours live in CSS (--gooey-confetti-1..5).
// Peaks stay within 52px above the shoulder line (34px into the card), so a
// toast 24px from the top of the screen keeps them on screen.
const CONFETTI_PIECES: Piece[] = [
  [-34, -30, 70, 220, 1, 'bar', 0],
  [-18, -46, 88, -180, 2, 'dot', 20],
  [-4, -40, 84, 260, 3, 'squiggle', 40],
  [8, -52, 96, -220, 5, 'dot', 10],
  [20, -36, 78, 300, 4, 'bar', 60],
  [30, -50, 100, -160, 1, 'dot', 30],
  [42, -28, 72, 200, 2, 'bar', 80],
  [52, -46, 92, -260, 3, 'dot', 50],
  [64, -34, 80, 240, 1, 'squiggle', 100],
  [74, -24, 64, -300, 4, 'dot', 70],
  [-26, -20, 56, 180, 2, 'dot', 90],
  [14, -24, 62, -200, 5, 'bar', 110],
  [36, -42, 88, 140, 3, 'bar', 40],
  [58, -52, 98, -140, 1, 'dot', 120],
  [-8, -30, 74, 220, 4, 'dot', 60],
]
const SQUIGGLE = (
  <svg width="10" height="6" viewBox="0 0 10 6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
    <path d="M1 4.2C2.2 1.6 3.4 1.6 4.4 3.4S6.8 5.2 9 1.8" />
  </svg>
)
// Bursts already played, by options object, so a hover re-expand (which
// remounts the body) doesn't replay it.
const playedConfetti = new WeakSet<object>()
// ponytail: mirrors PH in GooeyToast.tsx (the pill height); change both together.
const PILL_H = 34
// Long enough for the open's padding transition (0.35s) and the morph's settle.
const SETTLE_MS = 900

/** One colour for all, a list to cycle, or the themeable default palette slot. */
function pieceColor(colors: string | string[] | boolean | undefined, slot: number, i: number) {
  if (typeof colors === 'string') return colors
  if (Array.isArray(colors) && colors.length) return colors[i % colors.length]
  return `var(--gooey-confetti-${slot}, var(--_gooey-confetti-${slot}))`
}

function Confetti({ once, colors }: { once: object; colors?: string | string[] | boolean }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [play] = useState(() => !playedConfetti.has(once))
  useLayoutEffect(() => {
    if (!play) return
    playedConfetti.add(once)
    const el = ref.current
    const content = el?.closest('.gooey-content') as HTMLElement | null
    const header = content?.querySelector('.gooey-header')
    if (!el || !content || !header) return
    // Placed again every frame while the card settles (content padding and
    // morph), then left alone: an ancestor of the layer may shift inside the
    // card meanwhile (a transformed child becomes its containing block).
    const place = () => {
      // Everything is worked out in screen space, then mapped into the
      // confetti's own coordinates, because toasts can be mirrored with
      // transforms (right-side wrappers, and pages that re-flip them). The card
      // is the content box (the morph locks it at its final width). The tab is
      // the pill: as wide as --gooey-pill-w (set by measure) and PILL_H tall,
      // anchored on the header's side. Read from those rather than the header's
      // box, which is still sliding while the content padding animates.
      const c = content.getBoundingClientRect()
      const h = header.getBoundingClientRect()
      // Scale on the way to the screen, per axis (the landing squish stretches x and y differently)
      const kx = c.width / (content.offsetWidth || 1)
      const ky = c.height / (content.offsetHeight || 1)
      const pillW = (parseFloat(content.style.getPropertyValue('--gooey-pill-w')) || h.width + 20) * kx
      const tabOnLeft = h.left + h.width / 2 < c.left + c.width / 2
      const tabEdge = tabOnLeft ? c.left + pillW : c.right - pillW
      const sx = tabOnLeft ? tabEdge + (c.right - tabEdge) / 3 : tabEdge - (tabEdge - c.left) / 3
      const sy = c.top + PILL_H * ky
      // Screen position of local (0,0) and of one local px along x and y.
      el.style.left = '0px'; el.style.top = '0px'
      const o = el.getBoundingClientRect()
      el.style.left = '100px'; el.style.top = '100px'
      const o2 = el.getBoundingClientRect()
      const lx = (o2.left - o.left) / 100 || 1
      const ly = (o2.top - o.top) / 100 || 1
      const x = (sx - o.left) / lx
      const edge = (tabEdge - o.left) / lx
      el.style.left = `${Math.round(x)}px`
      el.style.top = `${Math.round((sy - o.top) / ly)}px`
      // Pieces fly away from the tab, in local terms.
      const dir = x >= edge ? 1 : -1
      el.style.setProperty('--dir', String(dir))
      // The back layer's clip box starts at the tab edge, so a rising piece
      // never draws over the tab; it reaches 180px past the origin the other way.
      const toTab = Math.round(Math.abs(x - edge))
      el.style.setProperty('--_back-l', `${dir === 1 ? toTab : 180}px`)
      el.style.setProperty('--_back-w', `${toTab + 180}px`)
    }
    place()
    const start = performance.now()
    let raf = 0
    const settle = () => { place(); if (performance.now() - start < SETTLE_MS) raf = requestAnimationFrame(settle) }
    raf = requestAnimationFrame(settle)
    return () => cancelAnimationFrame(raf)
  }, [play, once])
  if (!play) return null
  const pieces = (layer: 'back' | 'front') => CONFETTI_PIECES.map(([jx, jy, fall, r, slot, kind, d], i) => (
    <span
      key={i}
      className={`gooey-confettiPiece gooey-confetti-${kind} gooey-confetti-${layer}`}
      style={{ '--jx': `${jx}px`, '--jy': `${jy}px`, '--fall': `${fall}px`, '--r': `${r}deg`, '--d': `${d}ms`, '--c': pieceColor(colors, slot, i) } as CSSProperties}
    >
      {kind === 'squiggle' && SQUIGGLE}
    </span>
  ))
  return (
    <span ref={ref} className="gooey-confetti" aria-hidden>
      <span className="gooey-confettiBack"><span className="gooey-confettiOrigin">{pieces('back')}</span></span>
      <span className="gooey-confettiFront">{pieces('front')}</span>
    </span>
  )
}

export function AchievementBody({ o }: { o: GooeyAchievementOptions }) {
  const days = o.days ?? []
  const fmt = new Intl.DateTimeFormat(undefined, { weekday: 'narrow' })
  const long = new Intl.DateTimeFormat(undefined, { weekday: 'long' })
  const dayAt = (i: number) => new Date(Date.now() - (days.length - 1 - i) * 86_400_000)
  return (
    <div className="gooey-preset gooey-preset-achievement">
      {o.confetti !== false && <Confetti once={o} colors={o.confetti} />}
      {(o.badge !== undefined || o.text) && (
        <div className="gooey-presetRow gooey-presetRow-start">
          {o.badge !== undefined && <span className="gooey-badge" aria-hidden>{o.badge}</span>}
          {o.text && <p className="gooey-presetText">{o.text}</p>}
        </div>
      )}
      {(days.length > 0 || o.best !== undefined) && (
        <div className="gooey-presetRow">
          <ol className="gooey-days" aria-label={`${days.filter(Boolean).length} of ${days.length} days`}>
            {days.map((d, i) => (
              <li
                key={i}
                className={`gooey-day${d ? ' gooey-day-done' : ''}${i === days.length - 1 ? ' gooey-day-today' : ''}`}
                title={`${long.format(dayAt(i))}${d ? ' ✓' : ''}`}
                aria-hidden
              >
                {fmt.format(dayAt(i))}
              </li>
            ))}
          </ol>
          {o.best !== undefined && <span className="gooey-presetMono gooey-presetGold">best {o.best}</span>}
        </div>
      )}
    </div>
  )
}

export function StepsBody({ o, done }: { o: GooeyStepsOptions; done: Done }) {
  const total = o.steps.length
  const count = o.steps.filter(s => s.done).length
  const current = o.current ?? o.steps.findIndex(s => !s.done)
  return (
    <div className="gooey-preset">
      {/* ponytail: the design puts "n/m" in the header; titles are plain strings, so it sits by the bar */}
      <div className="gooey-presetRow">
        <div
          className="gooey-stepsTrack"
          role="progressbar"
          aria-label="Steps done"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={count}
        >
          <div className="gooey-stepsFill" style={{ '--p': total ? count / total : 0 } as CSSProperties} />
        </div>
        <span className="gooey-presetMono gooey-presetInfo">{count}/{total}</span>
      </div>
      <ol className="gooey-steps">
        {o.steps.map((s, i) => {
          const isCurrent = i === current && !s.done
          return (
            <li key={i} className={`gooey-step${s.done ? ' gooey-step-done' : ''}${isCurrent ? ' gooey-step-current' : ''}`}>
              <span className="gooey-stepMark" aria-hidden>{s.done && <CheckIcon />}</span>
              <span className="gooey-stepLabel">
                {s.label}
                {s.done && <span className="gooey-srOnly"> (done)</span>}
              </span>
              {isCurrent && o.onStart && (
                <button type="button" className="gooey-presetLink gooey-presetMono" onClick={done(() => o.onStart!(i))} aria-label={`Start: ${s.label}`}>
                  start <span aria-hidden>→</span>
                </button>
              )}
            </li>
          )
        })}
      </ol>
    </div>
  )
}

// ---------------------------------------------------------------------------
// The methods
// ---------------------------------------------------------------------------

export function createNotificationPresets(api: PresetApi) {
  /** Shared plumbing: id, the "button press closes the toast" helper, base options. */
  function open(
    o: GooeyPresetBaseOptions,
    defaultDuration: number | undefined,
    build: (done: Done) => { title: string; type: GooeyToastType; description: ReactNode; icon?: ReactNode; showProgress?: boolean; titleMeta?: string },
  ) {
    const id = o.id ?? newId()
    const done: Done = fn => () => { fn?.(); api.dismiss(id) }
    const { title, type, ...rest } = build(done)
    const d = o.duration ?? defaultDuration
    const stayOpen = d === Infinity
    return api.show(title, type, {
      ...rest,
      id,
      onDismiss: o.onDismiss,
      onAutoClose: o.onAutoClose,
      sound: o.sound,
      classNames: o.classNames,
      preset: o.preset,
      spring: o.spring,
      bounce: o.bounce,
      timing: d === undefined ? undefined : { displayDuration: stayOpen ? STAY_OPEN : d },
      // The bodies carry their own times (or none), so the global timestamp stays off.
      showTimestamp: false,
      // A countdown bar over ~24 days would just sit there full.
      ...(stayOpen ? { showProgress: false } : {}),
    })
  }

  const message = (o: GooeyMessageOptions) => open(o, 8000, done => ({
    title: o.from,
    type: 'default',
    icon: <Avatar name={o.from} src={o.avatar} />,
    description: <MessageBody o={o} done={done} />,
    showProgress: false,
  }))

  const call = (o: GooeyCallOptions) => open(o, Infinity, done => ({
    title: o.title,
    type: 'default',
    icon: <AvatarStack people={o.people} />,
    description: <CallBody o={o} done={done} />,
    showProgress: false,
  }))

  const share = (o: GooeyShareOptions) => open(o, 8000, done => ({
    title: `${o.from} shared a file`,
    type: 'default',
    icon: <Avatar name={o.from} src={o.avatar} />,
    description: <ShareBody o={o} done={done} />,
    showProgress: false,
  }))

  const countdowns = new Map<Id, ReturnType<typeof setInterval>>()
  const stopCountdown = (id: Id) => {
    clearInterval(countdowns.get(id))
    countdowns.delete(id)
  }

  const connection = Object.assign(
    (o: GooeyConnectionOptions = {}) => {
      const id = o.id ?? newId()
      // The countdown sits in titleMeta ("retry in 3s"), cleared at 0.
      const metaFor = (s: number) => (s > 0 ? `retry in ${s}s` : '')
      let left = o.retryIn ?? 0
      api.show(o.title ?? "You're offline", 'warning', {
        id,
        titleMeta: metaFor(left) || undefined,
        icon: <Dot tone="muted"><WifiIcon off /></Dot>,
        // The pill waits for connection.online() or dismiss().
        duration: Infinity,
        showTimestamp: false,
        sound: o.sound,
        onDismiss: dismissedId => { stopCountdown(dismissedId); o.onDismiss?.(dismissedId) },
      })
      if (left > 0) {
        countdowns.set(id, setInterval(() => {
          left -= 1
          api.updateQuietly(id, { titleMeta: metaFor(left) })
          if (left <= 0) stopCountdown(id)
        }, 1000))
      }
      return id
    },
    {
      /** Flip an offline pill to "Back online"; it then closes on the normal timer. */
      online: (id: Id, o: GooeyConnectionOnlineOptions = {}) => {
        stopCountdown(id)
        api.update(id, {
          title: o.title ?? 'Back online',
          titleMeta: '',
          type: 'success',
          icon: <Dot tone="success"><WifiIcon /></Dot>,
          description: <OnlineBody synced={o.synced} />,
        })
      },
    },
  )

  const appUpdate = (o: GooeyAppUpdateOptions) => open(o, 8000, done => ({
    title: o.title ?? 'Update available',
    titleMeta: `v${o.version.replace(/^v/, '')}`,
    type: 'info',
    icon: <Dot tone="info"><ArrowUpIcon /></Dot>,
    description: <AppUpdateBody o={o} done={done} />,
    showProgress: false,
  }))

  const permission = (o: GooeyPermissionOptions) => open(o, Infinity, done => ({
    title: o.title,
    type: 'default',
    icon: <Dot tone="purple"><BellIcon /></Dot>,
    description: <PermissionBody o={o} done={done} />,
  }))

  const payment = (o: GooeyPaymentOptions) => open(o, undefined, done => ({
    title: o.title ?? 'Payment received',
    type: 'success',
    icon: <Dot tone="success"><span className="gooey-presetDotGlyph">{splitAmount(o.amount, o.currency).symbol}</span></Dot>,
    description: <PaymentBody o={o} done={done} />,
  }))

  const achievement = (o: GooeyAchievementOptions) => open(o, undefined, () => ({
    title: o.title,
    type: 'success',
    icon: <Dot tone="gold"><FlameIcon /></Dot>,
    description: <AchievementBody o={o} />,
  }))

  const steps = (o: GooeyStepsOptions) => open(o, undefined, done => ({
    title: o.title,
    type: 'info',
    icon: <Dot tone="info"><ChecklistIcon /></Dot>,
    description: <StepsBody o={o} done={done} />,
    // It has its own progress bar; a countdown bar under it reads as a second one.
    showProgress: false,
  }))

  return { message, call, share, connection, appUpdate, permission, payment, achievement, steps }
}

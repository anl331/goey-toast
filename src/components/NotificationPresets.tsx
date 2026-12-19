import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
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
  /** Change the title without a screen reader announcement (for countdowns). */
  setTitleQuietly: (id: Id, title: string) => void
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
      <div className="gooey-presetButtons">
        <Button variant="primary" onClick={done(o.onRestart)}>Restart now</Button>
        {o.onLater && <Button variant="ghost" onClick={done(o.onLater)}>Later</Button>}
        {o.size && <span className="gooey-presetMono gooey-presetMuted gooey-presetEnd">{o.size}</span>}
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

// Confetti burst from the open card's upper-right corner (mirrored for
// right-side toasts in CSS). Each piece arcs up to (x, y), then falls by `fall`
// while drifting on, spinning to r deg and fading. Plays once on mount.
type Piece = [x: number, y: number, fall: number, r: number, color: string, kind: 'dot' | 'bar' | 'squiggle', delay: number]
const GOLD = '#D69E2E', GOLD_LIGHT = '#F3CF7A', GREEN = '#1F9D55', PURPLE = '#7C3AED', INFO = '#2563EB'
const CONFETTI_PIECES: Piece[] = [
  // Peaks stay within ~68px above the origin, which sits 54px into the card,
  // so a toast 24px from the top edge keeps its confetti on screen.
  [-38, -42, 60, 200, GOLD, 'bar', 0],
  [-16, -58, 70, -160, GREEN, 'dot', 20],
  [6, -66, 64, 240, PURPLE, 'squiggle', 40],
  [24, -52, 72, -220, GOLD_LIGHT, 'dot', 10],
  [40, -68, 80, 300, INFO, 'bar', 60],
  [52, -42, 66, -180, GOLD, 'dot', 30],
  [66, -60, 76, 260, GREEN, 'squiggle', 80],
  [78, -32, 58, -240, PURPLE, 'bar', 50],
  [90, -50, 70, 200, GOLD, 'dot', 100],
  [104, -64, 84, -300, INFO, 'dot', 70],
  [112, -28, 54, 220, GREEN, 'bar', 120],
  [-26, -24, 48, -140, PURPLE, 'dot', 90],
  [30, -30, 52, 180, GOLD_LIGHT, 'bar', 110],
  [124, -46, 74, -200, GOLD, 'squiggle', 40],
]
const SQUIGGLE = (
  <svg width="10" height="6" viewBox="0 0 10 6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
    <path d="M1 4.2C2.2 1.6 3.4 1.6 4.4 3.4S6.8 5.2 9 1.8" />
  </svg>
)
const CONFETTI = (
  <span className="gooey-confetti" aria-hidden>
    {CONFETTI_PIECES.map(([x, y, fall, r, c, kind, d], i) => (
      <span
        key={i}
        className={`gooey-confettiPiece gooey-confetti-${kind}`}
        style={{ '--x': `${x}px`, '--y': `${y}px`, '--fall': `${fall}px`, '--r': `${r}deg`, '--d': `${d}ms`, color: c } as CSSProperties}
      >
        {kind === 'squiggle' && SQUIGGLE}
      </span>
    ))}
  </span>
)

export function AchievementBody({ o }: { o: GooeyAchievementOptions }) {
  const days = o.days ?? []
  const fmt = new Intl.DateTimeFormat(undefined, { weekday: 'narrow' })
  const long = new Intl.DateTimeFormat(undefined, { weekday: 'long' })
  const dayAt = (i: number) => new Date(Date.now() - (days.length - 1 - i) * 86_400_000)
  return (
    <div className="gooey-preset gooey-preset-achievement">
      {CONFETTI}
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
      const base = o.title ?? "You're offline"
      const titleFor = (s: number) => (s > 0 ? `${base} · retry in ${s}s` : base)
      let left = o.retryIn ?? 0
      api.show(titleFor(left), 'warning', {
        id,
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
          api.setTitleQuietly(id, titleFor(left))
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

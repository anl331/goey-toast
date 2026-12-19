import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { GooeyToast } from 'goey-toast/internal'
import type { GooeyToastType } from 'goey-toast/internal'
import { capture } from './presetCapture'
import type { Captured } from './presetCapture'

/*
 * Small visuals for changelog items: the real toast component, rendered
 * standalone and inert (like the hero), so they always match the library.
 * Decorative: aria-hidden, no pointer input on the toasts themselves.
 */

const NEVER = 1_000_000_000 // never auto-collapse
const noop = () => {}

function Toast({ t, open }: { t: Captured; open?: boolean }) {
  return (
    <div className="clv-toast" inert>
      <GooeyToast
        title={t.title}
        titleMeta={t.titleMeta}
        type={t.type}
        phase={t.type}
        icon={t.icon}
        description={open ? t.description : undefined}
        showProgress={false}
        showTimestamp={false}
        timing={{ displayDuration: NEVER }}
      />
    </div>
  )
}

function Stage({ children, tall }: { children: ReactNode; tall?: boolean }) {
  return (
    <div className="clv" data-tall={tall || undefined} aria-hidden="true">
      {children}
    </div>
  )
}

/** The nine presets, as their pills. */
export function PresetsVisual() {
  const [pills] = useState(() => [
    capture((g) => g.message({ from: 'Maya Chen', text: 'Can we push the review to 3:30?', onReply: noop })),
    capture((g) => g.call({ title: 'Design sync', people: [{ name: 'Ana Ruiz' }, { name: 'Leo Park' }, { name: 'Sam Rivera' }, { name: 'Kim Lee' }], onJoin: noop })),
    capture((g) => g.share({ from: 'Ana', file: { name: 'Q3 report.pdf' }, onOpen: noop })),
    capture((g) => g.connection({ retryIn: 0 })),
    capture((g) => g.appUpdate({ version: '2.4', notes: [], onRestart: noop })),
    capture((g) => g.permission({ title: 'Turn on notifications', text: '', onAllow: noop })),
    capture((g) => g.payment({ amount: 1240, currency: 'USD' })),
    capture((g) => g.achievement({ title: '7-day streak', confetti: false })),
    capture((g) => g.steps({ title: 'Set up workspace', steps: [] })),
  ])
  return (
    <Stage>
      {pills.map((t) => (
        <Toast key={t.title} t={t} />
      ))}
    </Stage>
  )
}

/** titleMeta: the muted label inside the pill. */
export function TitleMetaVisual() {
  const [t] = useState(() => capture((g) => g.appUpdate({ version: '2.4', notes: [], onRestart: noop })))
  return (
    <Stage>
      <Toast t={t} />
    </Stage>
  )
}

/** Neutral default dot next to the colored types. */
export function DotsVisual() {
  const types: GooeyToastType[] = ['default', 'success', 'error', 'warning', 'info']
  return (
    <Stage>
      {types.map((type) => (
        <Toast key={type} t={{ type, title: type === 'default' ? 'Default' : type[0].toUpperCase() + type.slice(1) }} />
      ))}
    </Stage>
  )
}

/** A long title ellipsizes instead of stretching the pill. */
export function TruncateVisual() {
  return (
    <Stage>
      <Toast t={{ type: 'info', title: 'Your weekly analytics report for December is ready to view' }} />
    </Stage>
  )
}

/**
 * The achievement card opening with its confetti pop. Plays when it mounts;
 * hover (or tap) replays it. The library skips the confetti under reduced motion.
 */
export function ConfettiVisual() {
  const [run, setRun] = useState(0)
  const [t, setT] = useState(() => streak())
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const id = setTimeout(() => setOpen(true), 350)
    return () => clearTimeout(id)
  }, [run])
  const replay = () => {
    setOpen(false)
    setT(streak()) // a fresh options object, so the one-shot confetti plays again
    setRun((r) => r + 1)
  }
  return (
    <div className="clv clv--confetti" aria-hidden="true" onMouseEnter={replay} onClick={replay}>
      <Toast key={run} t={t} open={open} />
    </div>
  )
}

function streak() {
  return capture((g) => g.achievement({ title: '7-day streak', text: 'You wrote every day this week.', badge: 7, days: [true, true, true, true, true, true, true], best: 12 }))
}

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { gooeyToast, animationPresets, GooeyToaster } from 'goey-toast'
import type { AnimationPresetName } from 'goey-toast'
import { DefaultIcon, ErrorIcon, InfoIcon, SuccessIcon, WarningIcon } from 'goey-toast/icons'
import type { ToastType } from './builder'
import { CodeBlock } from './Code'
import { SpinIcon } from './icons'
import { toastTone, DEMO_DEFAULTS, sleep, failAfter, useCopy } from './site'
import { gooKeyframes, prepareGoo } from './themeGoo'
import type { SiteTheme, ToastTarget } from './site'
import { fireBuilderToast, generateCode, toasterProps } from './builder'
import type { Builder, Position } from './builder'

/* ------------------------------------------------------------------ */
/* Small controls                                                      */
/* ------------------------------------------------------------------ */

function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} className="switch" data-on={on} onClick={() => onChange(!on)}>
      <span className="switch-knob" />
    </button>
  )
}

/* One pill that slides to the active button. It is a full-width layer clipped
   down to the active button with clip-path, so moving it only repaints (no
   layout) and the corners stay round at any width. */
function useSlidingPill(active: unknown) {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const place = () => {
      const a = el.querySelector<HTMLElement>('[data-active="true"]')
      if (!a) return
      el.style.setProperty('--pill-l', `${a.offsetLeft}px`)
      el.style.setProperty('--pill-r', `${el.clientWidth - a.offsetLeft - a.offsetWidth}px`)
    }
    place()
    // Turn the transition on only after the first placement, so it never
    // slides in from the edge on mount.
    const raf = requestAnimationFrame(() => el.setAttribute('data-pill-ready', ''))
    const ro = new ResizeObserver(place)
    ro.observe(el)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
    }
  }, [active])
  return ref
}

const Pill = () => <span className="pill" aria-hidden="true" />

function Segmented<T extends string>({ value, options, onChange, label, big }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string; big?: boolean }) {
  const ref = useSlidingPill(value)
  return (
    <div ref={ref} className={big ? 'tabs tabs--fit' : 'seg'} role="radiogroup" aria-label={label}>
      <Pill />
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={value === o.value} className={big ? 'tab' : 'seg-btn'} data-active={value === o.value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

function Row({ label, children, htmlFor }: { label: string; children: ReactNode; htmlFor?: string }) {
  return (
    <div className="ctl-row">
      {htmlFor ? <label className="ctl-label" htmlFor={htmlFor}>{label}</label> : <span className="ctl-label">{label}</span>}
      {children}
    </div>
  )
}

function Slider({ id, label, value, display, min, max, step, onChange, disabled }: { id: string; label: string; value: number; display: string; min: number; max: number; step: number; onChange: (v: number) => void; disabled?: boolean }) {
  const pct = ((value - min) / (max - min)) * 100
  return (
    <div className="ctl-slider" data-disabled={disabled || undefined}>
      <div className="ctl-slider-head">
        <label className="ctl-label" htmlFor={id}>{label}</label>
        <span className="ctl-value">{display}</span>
      </div>
      <input id={id} type="range" className="range" min={min} max={max} step={step} value={value} disabled={disabled} style={{ ['--pct' as string]: `${pct}%` }} onChange={(e) => onChange(Number(e.target.value))} />
    </div>
  )
}

// The toast's own icons and color classes, so the chips always match it.
const TYPES: { type: ToastType; label: string; Icon: typeof SuccessIcon; color: string }[] = [
  { type: 'success', label: 'Success', Icon: SuccessIcon, color: 'gooey-titleSuccess' },
  { type: 'error', label: 'Error', Icon: ErrorIcon, color: 'gooey-titleError' },
  { type: 'warning', label: 'Warning', Icon: WarningIcon, color: 'gooey-titleWarning' },
  { type: 'info', label: 'Info', Icon: InfoIcon, color: 'gooey-titleInfo' },
  { type: 'default', label: 'Default', Icon: DefaultIcon, color: 'gooey-titleDefault' },
]
const POSITIONS: Position[] = ['top-left', 'top-center', 'top-right', 'bottom-left', 'bottom-center', 'bottom-right']
const PRESETS: AnimationPresetName[] = ['smooth', 'bouncy', 'subtle', 'snappy']

/* ------------------------------------------------------------------ */
/* Examples                                                            */
/* ------------------------------------------------------------------ */

const UPLOAD_SNIPPET = `<GooeyToaster />

const id = gooeyToast.promise(upload.done, {
  loading: 'Uploading report.pdf',
  success: 'Upload complete',
  error: 'Upload failed',
  description: {
    success: 'report.pdf · 2.4 MB uploaded and processed.',
  },
})

upload.onProgress((fraction) => {
  gooeyToast.update(id, { progress: fraction }) // 0–1
})`

// Liquid upload progress: a promise toast, fed with gooeyToast.update(id, { progress }).
function uploadProgress() {
  let done = () => {}
  const upload = new Promise<void>((resolve) => { done = resolve })
  const id = gooeyToast.promise(upload, {
    ...DEMO_DEFAULTS,
    loading: 'Uploading report.pdf',
    success: 'Upload complete',
    error: 'Upload failed',
    description: { success: 'report.pdf · 2.4 MB uploaded and processed.' },
  })
  let p = 0
  const tick = setInterval(() => {
    p = Math.min(1, p + 0.07 + Math.random() * 0.09)
    gooeyToast.update(id, { progress: p })
    if (p >= 1) {
      clearInterval(tick)
      setTimeout(done, 350)
    }
  }, 320)
}

function updateInPlace() {
  const id = gooeyToast('Uploading...', { ...DEMO_DEFAULTS, icon: <SpinIcon /> })
  setTimeout(() => {
    gooeyToast.update(id, { title: 'Upload complete!', type: 'success', icon: null, description: 'Your file has been uploaded and processed.' })
  }, 2000)
}

function customBody() {
  gooeyToast.success('Deployment complete', {
    ...DEMO_DEFAULTS,
    description: (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minWidth: 300 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
          <span style={{ opacity: 0.6 }}>Environment</span>
          <span style={{ fontWeight: 600 }}>Production</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
          <span style={{ opacity: 0.6 }}>Branch</span>
          <span style={{ fontWeight: 600 }}>main @ 3f8a2c1</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
          <span style={{ opacity: 0.6 }}>Duration</span>
          <span style={{ fontWeight: 600 }}>2m 14s</span>
        </div>
        <div style={{ height: 1, background: 'currentColor', opacity: 0.12 }} />
        <div style={{ fontSize: 11, opacity: 0.6 }}>https://my-app.vercel.app</div>
      </div>
    ),
  })
}

type Example = { label: string; dot?: boolean; run: () => void }

const MORE_EXAMPLES: Example[] = [
  { label: 'Default', run: () => gooeyToast('Notification received', DEMO_DEFAULTS) },
  { label: 'Warning', run: () => gooeyToast.warning('Storage is almost full', DEMO_DEFAULTS) },
  { label: 'Info', run: () => gooeyToast.info('New update available', DEMO_DEFAULTS) },
  { label: 'Error + description', run: () => gooeyToast.error('Connection lost', { ...DEMO_DEFAULTS, description: 'Unable to reach the server. Check your internet connection and try again.' }) },
  { label: 'Action + success pill', run: () => gooeyToast.info('Share link ready', { ...DEMO_DEFAULTS, description: 'Your share link has been generated and is ready to copy.', action: { label: 'Copy to Clipboard', onClick: () => navigator.clipboard?.writeText('https://example.com/share/abc123'), successLabel: 'Copied!' } }) },
  { label: 'Success (no spring)', run: () => gooeyToast.success('Changes Saved', { ...DEMO_DEFAULTS, spring: false }) },
  { label: 'Error + desc (no spring)', run: () => gooeyToast.error('Connection lost', { ...DEMO_DEFAULTS, spring: false, description: 'Unable to reach the server. Check your internet connection and try again.' }) },
  { label: 'Action (no spring)', run: () => gooeyToast.info('Share link ready', { ...DEMO_DEFAULTS, spring: false, description: 'Your share link has been generated and is ready to copy.', action: { label: 'Copy to Clipboard', onClick: () => navigator.clipboard?.writeText('https://example.com/share/abc123'), successLabel: 'Copied!' } }) },
  { label: 'Promise + error (pill)', run: () => gooeyToast.promise(failAfter(2000), { ...DEMO_DEFAULTS, loading: 'Saving...', success: 'Changes Saved', error: 'Something went wrong' }) },
  { label: 'Promise + error (expanded)', run: () => gooeyToast.promise(failAfter(2000), { ...DEMO_DEFAULTS, loading: 'Uploading file...', success: 'Upload complete', error: 'Upload failed', description: { error: "You've used 95% of your available storage. Please upgrade and plan to continue." }, action: { error: { label: 'Action Button', onClick: () => gooeyToast.info('Retrying...', DEMO_DEFAULTS) } } }) },
  { label: 'Promise + success (expanded)', run: () => gooeyToast.promise(sleep(2000), { ...DEMO_DEFAULTS, loading: 'Processing...', success: 'All done!', error: 'Failed', description: { success: 'Your data has been processed and saved successfully.' } }) },
  { label: 'Progress bar', run: () => gooeyToast.info('Downloading update...', { ...DEMO_DEFAULTS, description: 'This may take a moment.', showProgress: true }) },
  { label: 'With callback', run: () => gooeyToast.info('Watch me disappear', { ...DEMO_DEFAULTS, onDismiss: () => gooeyToast.success('Previous toast dismissed!', DEMO_DEFAULTS) }) },
]

// Notification presets. Their buttons close the toast; nothing else to do here.
const P = { spring: DEMO_DEFAULTS.spring, bounce: DEMO_DEFAULTS.bounce }
const noop = () => {}
const PRESET_EXAMPLES: Example[] = [
  { label: 'Message', run: () => gooeyToast.message({ ...P, from: 'Maya Chen', text: 'Can we push the review to 3:30?', time: '2m', onReply: noop, onMarkRead: noop }) },
  { label: 'Call', run: () => gooeyToast.call({ ...P, title: 'Design sync', people: [{ name: 'Ana Ruiz' }, { name: 'Leo Park' }, { name: 'Sam Rivera' }, { name: 'Kim Lee' }], live: new Date(Date.now() - 4 * 60_000), duration: 10_000, onJoin: noop, onDecline: noop }) },
  { label: 'File shared', run: () => gooeyToast.share({ ...P, from: 'Ana Ruiz', note: 'Notes are on page 3.', file: { name: 'Q3 report.pdf', size: '2.4 MB', meta: '12 pages' }, onOpen: noop }) },
  { label: 'Payment', run: () => gooeyToast.payment({ ...P, amount: 1240, currency: 'USD', from: 'Northwind Studio', receipt: { id: 'INV-2041', method: 'Visa ••4242' } }) },
  { label: 'Update', run: () => gooeyToast.appUpdate({ ...P, version: '2.4', notes: ['Faster sync', 'Dark mode', '12 bug fixes'], detail: '18 MB', onRestart: noop, onLater: noop }) },
  { label: 'Streak', run: () => gooeyToast.achievement({ ...P, title: '7-day streak', text: 'You wrote every day this week.', badge: 7, days: [true, true, true, true, true, true, true], best: 12 }) },
  { label: 'Checklist', run: () => gooeyToast.steps({ ...P, title: 'Set up workspace', steps: [{ label: 'Create your account', done: true }, { label: 'Invite your team', done: true }, { label: 'Connect a calendar' }, { label: 'Send your first update' }], onStart: noop }) },
  { label: 'Permission', run: () => gooeyToast.permission({ ...P, title: 'Turn on notifications', text: 'Get a ping when someone mentions you.', duration: 10_000, onAllow: noop, onDeny: noop }) },
  {
    label: 'Offline → online',
    run: () => {
      const id = gooeyToast.connection({ retryIn: 3 })
      setTimeout(() => gooeyToast.connection.online(id, { synced: 3 }), 3600)
    },
  },
]

/* ------------------------------------------------------------------ */
/* Playground                                                          */
/* ------------------------------------------------------------------ */

type Tab = 'look' | 'motion' | 'behavior'

// Builder states an example chip already fired, so the re-fire debounce skips them.
const firedBuilders = new WeakSet<Builder>()

interface PlaygroundProps {
  b: Builder
  set: <K extends keyof Builder>(key: K, value: Builder[K]) => void
  setB: (fn: (prev: Builder) => Builder) => void
  siteTheme: SiteTheme
  toastTarget: ToastTarget
  setToastTarget: (t: ToastTarget) => void
}

export function Playground({ b, set, setB, siteTheme, toastTarget, setToastTarget }: PlaygroundProps) {
  const [tab, setTab] = useState<Tab>('look')
  const tabsRef = useSlidingPill(tab)
  // The panel swaps 150ms after the tab so the old one can fade out first;
  // the frame's height follows the inner content and glides (CSS).
  const [shownTab, setShownTab] = useState<Tab>('look')
  const frameRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (tab === shownTab) return
    const instant = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const t = setTimeout(() => setShownTab(tab), instant ? 0 : 150)
    return () => clearTimeout(t)
  }, [tab, shownTab])
  useLayoutEffect(() => {
    const frame = frameRef.current
    const inner = frame?.firstElementChild as HTMLElement | null
    if (!frame || !inner) return
    const ro = new ResizeObserver(() => {
      frame.style.height = `${inner.offsetHeight}px`
    })
    ro.observe(inner)
    return () => ro.disconnect()
  }, [])
  const [example, setExample] = useState('Success')
  const [showMore, setShowMore] = useState(false)
  // The upload example's snippet shows until the builder changes again.
  const [uploadShownFor, setUploadShownFor] = useState<Builder | null>(null)

  const tone = siteTheme
  const defaultFill = toastTone(siteTheme) === 'dark' ? '#17150f' : '#ffffff'

  // Builder changes re-fire a fresh live toast (debounced), replacing the
  // previous re-fired one, so the preview always shows the real thing.
  const [initialB] = useState(b)
  const refired = useRef<string | number | null>(null)
  useEffect(() => {
    if (b === initialB || firedBuilders.has(b)) return
    const t = setTimeout(() => {
      if (refired.current != null) gooeyToast.dismiss(refired.current)
      refired.current = fireBuilderToast(b)
    }, 400)
    return () => clearTimeout(t)
  }, [b, initialB])

  // Clicking an example brings the whole preview window on screen first, so
  // the toast is never fired into a part of the box that's scrolled away.
  const previewRef = useRef<HTMLDivElement>(null)
  const showPreview = () => {
    const el = previewRef.current
    if (!el || toastTarget !== 'preview') return
    const r = el.getBoundingClientRect()
    const navH = document.querySelector('.site-nav')?.getBoundingClientRect().height ?? 0
    if (r.top >= navH && r.bottom <= window.innerHeight) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' })
  }

  // Dev guard: exactly one Sonner toaster on the page (HMR can leave strays).
  useEffect(() => {
    if (!import.meta.env.DEV) return
    const t = setTimeout(() => {
      const n = document.querySelectorAll('section[aria-label^="Notifications"]').length
      if (n !== 1) console.error(`[playground] expected exactly 1 toaster, found ${n}`)
    }, 500)
    return () => clearTimeout(t)
  }, [toastTarget])

  const loadAndFire = (patch: Partial<Builder>) => {
    const next = { ...b, ...patch }
    firedBuilders.add(next) // fired right here; the debounce above skips it
    setB(() => next)
    fireBuilderToast(next)
  }

  // Preview ⇄ code: the same box; the code layer is revealed with the theme
  // switch's goo (path() clip frames), spreading from the toggle button.
  const [view, setView] = useState<'preview' | 'code'>('preview')
  const [codeLayer, setCodeLayer] = useState(false)
  const codeRef = useRef<HTMLDivElement>(null)
  const pageRef = useRef<HTMLDivElement>(null)
  const viewBtnRef = useRef<HTMLButtonElement>(null)
  const codeCopy = useCopy()
  const gooFor = () => {
    const el = pageRef.current // same area as the code layer, which may be display: none
    const btn = viewBtnRef.current
    if (!el || !btn) return null
    const r = el.getBoundingClientRect()
    const br = btn.getBoundingClientRect()
    return [br.left + br.width / 2 - r.left, 0, Math.round(r.width), Math.round(r.height)] as const
  }
  useEffect(() => {
    const warm = () => {
      const g = gooFor()
      if (g) prepareGoo(...g)
    }
    const id = window.requestIdleCallback ? window.requestIdleCallback(warm) : window.setTimeout(warm, 300)
    return () => (window.cancelIdleCallback ? window.cancelIdleCallback(id) : window.clearTimeout(id))
  }, [])
  const toggleView = () => {
    const next = view === 'preview' ? 'code' : 'preview'
    setView(next)
    const el = codeRef.current
    const g = gooFor()
    if (!el || !g) {
      setCodeLayer(next === 'code')
      return null
    }
    setCodeLayer(true)
    el.getAnimations().forEach((a) => a.cancel())
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const anim =
      reduced || !CSS.supports('clip-path', "path('M0 0L1 0L1 1Z')")
        ? el.animate({ opacity: next === 'code' ? [0, 1] : [1, 0] }, { duration: 180, fill: 'forwards' })
        : el.animate({ clipPath: next === 'code' ? gooKeyframes(...g) : [...gooKeyframes(...g)].reverse() }, { duration: 600, easing: 'linear', fill: 'forwards' })
    anim.onfinish = () => {
      if (next === 'preview') setCodeLayer(false)
    }
    return anim
  }

  const core: Example[] = [
    { label: 'Success', run: () => loadAndFire({ type: 'success', title: 'Changes saved', hasDesc: true, desc: 'Your changes have been saved and synced successfully.', hasAction: false }) },
    { label: 'Error + action', run: () => loadAndFire({ type: 'error', title: 'Payment declined', hasDesc: true, desc: 'Your card was declined. Update billing to keep your plan.', hasAction: true, actionLabel: 'Update card' }) },
    { label: 'With description', run: () => loadAndFire({ type: 'warning', title: 'Your session is about to expire', hasDesc: true, desc: "You've been inactive for 25 minutes. Please save your work or your session will end automatically.", hasAction: false }) },
    { label: 'Promise', run: () => gooeyToast.promise(sleep(2000), { ...DEMO_DEFAULTS, loading: 'Saving...', success: 'Changes Saved', error: 'Something went wrong' }) },
    { label: 'Upload progress', dot: true, run: () => { setUploadShownFor(b); uploadProgress() } },
    {
      label: 'Stack of 3',
      run: () => {
        gooeyToast.success('3 files uploaded', DEMO_DEFAULTS)
        setTimeout(() => gooeyToast.info('Sync started', DEMO_DEFAULTS), 180)
        setTimeout(() => gooeyToast('Backup scheduled', DEMO_DEFAULTS), 360)
      },
    },
    { label: 'Update in place', run: updateInPlace },
    { label: 'Custom body', run: customBody },
  ]
  // One row on desktop: the two core cards, then the presets; the rest, and
  // the older extras, sit under "More examples".
  const ROW = 9
  const ordered = [...core.slice(0, 2), ...PRESET_EXAMPLES, ...core.slice(2), ...MORE_EXAMPLES]
  const rowExamples = ordered.slice(0, ROW)
  const moreExamples = ordered.slice(ROW)

  // If the code view is open, morph back to the preview first, then fire, so
  // the toast is always seen arriving.
  const play = (ex: Example) => {
    setExample(ex.label)
    const fire = () => {
      showPreview()
      ex.run()
    }
    const back = view === 'code' ? toggleView() : null
    if (back) back.finished.then(fire, fire)
    else fire()
  }

  const code = uploadShownFor === b ? UPLOAD_SNIPPET : generateCode(b)

  return (
    <section className="playground" id="playground" aria-labelledby="playground-title">
      <div className="section-head">
        <h2 id="playground-title">Playground</h2>
        <p>Start from an example, tune every option, copy the code.</p>
      </div>

      <div className="chips" role="group" aria-label="Examples">
        {rowExamples.map((ex) => (
          <button key={ex.label} type="button" className="chip" data-active={example === ex.label} onClick={() => play(ex)}>
            {ex.dot && <span className="chip-dot" />}
            {ex.label}
          </button>
        ))}
        <button type="button" className="chip chip--ghost" aria-expanded={showMore} onClick={() => setShowMore((v) => !v)}>
          {showMore ? 'Fewer' : 'More examples'}
        </button>
      </div>
      {showMore && (
        <div className="chips chips--more" role="group" aria-label="More examples">
          {moreExamples.map((ex) => (
            <button key={ex.label} type="button" className="chip chip--small" data-active={example === ex.label} onClick={() => play(ex)}>
              {ex.dot && <span className="chip-dot" />}
              {ex.label}
            </button>
          ))}
        </div>
      )}

      <div className="workbench">
        <div className="controls">
          <div ref={tabsRef} className="tabs" role="tablist" aria-label="Options">
            <Pill />
            {(['look', 'motion', 'behavior'] as const).map((t) => (
              <button key={t} type="button" role="tab" id={`tab-${t}`} aria-selected={tab === t} aria-controls={`panel-${t}`} className="tab" data-active={tab === t} onClick={() => setTab(t)}>
                {t[0].toUpperCase() + t.slice(1)}
              </button>
            ))}
          </div>

          <div ref={frameRef} className="panel-frame" data-leaving={tab !== shownTab || undefined}>
          <div>
          {shownTab === 'look' && (
            <div className="panel" role="tabpanel" id="panel-look" aria-labelledby="tab-look">
              <div className="ctl-group">
                <span className="ctl-heading">Type</span>
                {/* gooey-wrapper + data-theme scopes the library's color variables. */}
                <div className="type-chips gooey-wrapper" data-theme={tone} data-gooey-elevated={b.elevated || undefined} role="radiogroup" aria-label="Type">
                  {TYPES.map(({ type, label, Icon, color }) => (
                    <button key={type} type="button" role="radio" aria-checked={b.type === type} className="type-chip" data-type={type} data-active={b.type === type} onClick={() => set('type', type)}>
                      <span className={`type-chip-icon gooey-iconWrapper ${color}`}><Icon size={18} /></span>
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="ctl-group">
                <label className="ctl-heading" htmlFor="pg-title">Title</label>
                <input id="pg-title" className="input" value={b.title} onChange={(e) => set('title', e.target.value)} placeholder="Toast title..." />
              </div>
              <div className="ctl-list">
                <Row label="Description"><Toggle label="Description" on={b.hasDesc} onChange={(v) => set('hasDesc', v)} /></Row>
                {b.hasDesc && (
                  <textarea className="input input--area" aria-label="Description text" value={b.desc} onChange={(e) => set('desc', e.target.value)} placeholder="Description text..." />
                )}
                <Row label="Action button"><Toggle label="Action button" on={b.hasAction} onChange={(v) => set('hasAction', v)} /></Row>
                {b.hasAction && (
                  <input className="input" aria-label="Action label" value={b.actionLabel} onChange={(e) => set('actionLabel', e.target.value)} placeholder="Button label..." />
                )}
                <Row label="Elevated"><Toggle label="Elevated" on={b.elevated} onChange={(v) => set('elevated', v)} /></Row>
                <Row label="Fill & border">
                  <div className="swatches">
                    <label className="swatch" title="Fill color" style={{ background: b.fillColor ?? defaultFill }}>
                      <input type="color" aria-label="Fill color" value={b.fillColor ?? defaultFill} onChange={(e) => set('fillColor', e.target.value)} />
                    </label>
                    <button type="button" className="swatch swatch--border" data-on={b.hasBorder} aria-pressed={b.hasBorder} aria-label="Border" title="Border" style={b.hasBorder ? { borderColor: b.borderColor, borderWidth: Math.max(1.5, b.borderWidth), borderStyle: 'solid' } : undefined} onClick={() => set('hasBorder', !b.hasBorder)} />
                  </div>
                </Row>
                {(b.fillColor || b.hasBorder) && (
                  <div className="sub-controls">
                    {b.fillColor && (
                      <div className="ctl-row">
                        <span className="ctl-label ctl-label--sub">Fill <span className="mono">{b.fillColor}</span></span>
                        <button type="button" className="link-btn" onClick={() => set('fillColor', null)}>Reset</button>
                      </div>
                    )}
                    {b.hasBorder && (
                      <>
                        <div className="ctl-row">
                          <span className="ctl-label ctl-label--sub">Border color</span>
                          <div className="color-field">
                            <input type="color" aria-label="Border color" value={b.borderColor} onChange={(e) => set('borderColor', e.target.value)} />
                            <input className="input input--hex" aria-label="Border color hex" value={b.borderColor} onChange={(e) => set('borderColor', e.target.value)} />
                          </div>
                        </div>
                        <Slider id="pg-bw" label="Border width" value={b.borderWidth} display={`${b.borderWidth}px`} min={0.5} max={4} step={0.5} onChange={(v) => set('borderWidth', v)} />
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {shownTab === 'motion' && (
            <div className="panel" role="tabpanel" id="panel-motion" aria-labelledby="tab-motion">
              <div className="ctl-group">
                <span className="ctl-heading">Preset</span>
                <div className="presets">
                  {PRESETS.map((p) => (
                    <button
                      key={p}
                      type="button"
                      className="preset"
                      aria-pressed={b.preset === p}
                      data-active={b.preset === p}
                      onClick={() => {
                        if (b.preset === p) set('preset', null)
                        else {
                          const cfg = animationPresets[p]
                          setB((prev) => ({ ...prev, preset: p, spring: cfg.spring, bounce: cfg.bounce }))
                        }
                      }}
                    >
                      <span className="preset-name">{p[0].toUpperCase() + p.slice(1)}</span>
                      <span className="preset-meta">bounce {animationPresets[p].bounce}</span>
                    </button>
                  ))}
                </div>
              </div>
              <Row label="Spring"><Toggle label="Spring" on={b.spring} onChange={(v) => setB((prev) => ({ ...prev, spring: v, preset: null }))} /></Row>
              <Slider id="pg-bounce" label="Bounce" value={b.bounce} display={b.spring ? b.bounce.toFixed(2) : 'off'} min={0.05} max={0.8} step={0.05} disabled={!b.spring} onChange={(v) => setB((prev) => ({ ...prev, bounce: v, preset: null }))} />
              <Slider id="pg-duration" label="Display duration" value={b.displayDuration} display={`${(b.displayDuration / 1000).toFixed(1)}s`} min={1000} max={20000} step={500} onChange={(v) => set('displayDuration', v)} />
              <div className="timeline" aria-hidden="true">
                <span className="ctl-heading">Timeline</span>
                <div className="timeline-bar">
                  <span style={{ flexBasis: '12%' }} className="tl-expand" />
                  <span style={{ flexGrow: 1 }} className="tl-display" />
                  <span style={{ flexBasis: '18%' }} className="tl-collapse" />
                </div>
                <div className="timeline-labels">
                  <span>expand</span>
                  <span>display {(b.displayDuration / 1000).toFixed(1)}s</span>
                  <span>collapse</span>
                </div>
              </div>
            </div>
          )}

          {shownTab === 'behavior' && (
            <div className="panel panel--tight" role="tabpanel" id="panel-behavior" aria-labelledby="tab-behavior">
              <div className="ctl-group">
                <span className="ctl-heading">Position</span>
                <div className="pos-grid" role="radiogroup" aria-label="Position">
                  {POSITIONS.map((p) => (
                    <button key={p} type="button" role="radio" aria-checked={b.position === p} aria-label={p} title={p} className={`pos pos--${p}`} data-active={b.position === p} onClick={() => set('position', p)}>
                      <span className="pos-bar" />
                    </button>
                  ))}
                </div>
              </div>
              <Row label="Progress bar"><Toggle label="Progress bar" on={b.showProgress} onChange={(v) => set('showProgress', v)} /></Row>
              <Row label="Timestamp"><Toggle label="Timestamp" on={b.showTimestamp} onChange={(v) => set('showTimestamp', v)} /></Row>
              <Row label="Close button">
                <Segmented label="Close button" value={b.closeButton === false ? 'off' : b.closeButton} onChange={(v) => set('closeButton', v === 'off' ? false : v)} options={[{ value: 'off', label: 'Off' }, { value: 'top-left', label: 'Left' }, { value: 'top-right', label: 'Right' }]} />
              </Row>
              <Row label="Close on Esc"><Toggle label="Close on Esc" on={b.closeOnEscape} onChange={(v) => set('closeOnEscape', v)} /></Row>
              <Row label="Swipe to dismiss"><Toggle label="Swipe to dismiss" on={b.swipeToDismiss} onChange={(v) => set('swipeToDismiss', v)} /></Row>
              <Row label="Sound">
                <Segmented label="Sound" value={b.sound} onChange={(v) => set('sound', v)} options={[{ value: 'off', label: 'Off' }, { value: 'tones', label: 'Tones' }, { value: 'file', label: 'File' }]} />
              </Row>
              <Row label="Queue">
                <div className="queue">
                  <select className="select" aria-label="Max queue" value={Number.isFinite(b.maxQueue) ? String(b.maxQueue) : 'inf'} onChange={(e) => set('maxQueue', e.target.value === 'inf' ? Infinity : Number(e.target.value))}>
                    <option value="inf">max ∞</option>
                    <option value="1">max 1</option>
                    <option value="3">max 3</option>
                    <option value="5">max 5</option>
                  </select>
                  <span className="queue-sep">·</span>
                  <select className="select select--strong" aria-label="Queue overflow" value={b.queueOverflow} onChange={(e) => set('queueOverflow', e.target.value as Builder['queueOverflow'])}>
                    <option value="drop-oldest">drop oldest</option>
                    <option value="drop-newest">drop newest</option>
                  </select>
                </div>
              </Row>
              <Row label="Direction">
                <Segmented label="Direction" value={b.dir} onChange={(v) => set('dir', v)} options={[{ value: 'ltr', label: 'LTR' }, { value: 'rtl', label: 'RTL' }]} />
              </Row>
            </div>
          )}
          </div>
          </div>
        </div>

        <div className="preview-col">
          {/* A mini page: browser chrome on top, the page under it. Toasts fired
              "In preview" play on this page exactly as on the real one (the page
              area is the containing block for the toaster's fixed list). The
              Code button turns the same box into the snippet with a goo reveal. */}
          <div ref={previewRef} className="preview" data-view={view}>
            <div className="mini-chrome">
              <span className="mini-dots" aria-hidden="true"><i /><i /><i /></span>
              <span className="mini-url" aria-hidden="true">your-app.com</span>
              <div className="mini-actions">
                {view === 'code' && (
                  <button type="button" className="mini-btn" onClick={() => codeCopy.copy(code)}>
                    {codeCopy.copied ? 'Copied' : 'Copy'}
                  </button>
                )}
                <button
                  ref={viewBtnRef}
                  type="button"
                  className="mini-btn mini-btn--toggle"
                  aria-pressed={view === 'code'}
                  aria-controls="pg-code"
                  onClick={toggleView}
                >
                  {view === 'code' ? 'Preview' : 'Code'}
                </button>
              </div>
            </div>
            <div ref={pageRef} className="mini-page">
              <p className="mini-hint" data-page={toastTarget === 'page' || undefined}>
                {toastTarget === 'page' ? 'Playing on page: toasts show in the page corner' : 'Pick an example or press Fire toast'}
              </p>
              {/* App drops the page toaster while this one plays, so there is only one. */}
              {toastTarget === 'preview' && <GooeyToaster key="preview-toaster" {...toasterProps(b, toastTone(siteTheme))} />}
            </div>
            <div id="pg-code" ref={codeRef} className="mini-code" data-open={codeLayer || undefined} aria-hidden={view !== 'code'}>
              <CodeBlock code={code} copy={false} className="code--builder" />
            </div>
          </div>
          <div className="preview-bar">
            <Segmented
              label="Play toasts"
              value={toastTarget}
              onChange={setToastTarget}
              options={[{ value: 'preview', label: 'In preview' }, { value: 'page', label: 'On page' }]}
              big
            />
            <span className="sr-only" aria-live="polite">{codeCopy.copied ? 'Copied to clipboard' : ''}</span>
            <button type="button" className="chip" data-active="true" onClick={() => fireBuilderToast(b)}>
              Fire toast
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}

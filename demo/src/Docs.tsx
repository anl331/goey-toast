import { useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { gooeyToast } from 'goey-toast'
import { CodeBlock, Inline } from './Code'
import { SearchIcon } from './icons'
import { FlatVsElevatedVisual, PresetsVisual, TitleMetaDocVisual, UploadProgressVisual } from './ChangelogVisuals'
import { DEMO_DEFAULTS, sleep, failAfter, useCopy } from './site'

/* ------------------------------------------------------------------ */
/* Building blocks                                                     */
/* ------------------------------------------------------------------ */

function Table({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return (
    <div className="table-wrap">
      <table className="doc-table">
        <thead>
          <tr>{head.map((h) => <th key={h} scope="col">{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) => <td key={j}>{c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Try({ children }: { children: ReactNode }) {
  return <div className="try-btns">{children}</div>
}

/** "New in 1.0" marker: real text, so it doesn't rely on colour. */
function New() {
  return <span className="new-badge">New</span>
}

function H3({ id, children, isNew }: { id: string; children: ReactNode; isNew?: boolean }) {
  return (
    <h3 id={id} className="doc-h3" data-new={isNew || undefined}>
      <span className="doc-h3-text">{children}</span>
      {isNew && <New />}
    </h3>
  )
}

/** A rail label whose New badge stays on the line of the last word. */
function Label({ text, isNew }: { text: string; isNew?: boolean }) {
  if (!isNew) return <>{text}</>
  const i = text.lastIndexOf(' ')
  return (
    <>
      {text.slice(0, i + 1)}
      <span className="nowrap">{text.slice(i + 1)}<New /></span>
    </>
  )
}

/** A table cell name with the marker after it. */
const fresh = (name: string) => <span className="nowrap">{name}<New /></span>

// Preset buttons below: the demo's spring, and callbacks that only close the toast.
const DEMO_PRESET = { spring: DEMO_DEFAULTS.spring, bounce: DEMO_DEFAULTS.bounce }
const noop = () => {}

const PMS = [
  { id: 'npm', cmd: 'npm install goey-toast motion' },
  { id: 'pnpm', cmd: 'pnpm add goey-toast motion' },
  { id: 'yarn', cmd: 'yarn add goey-toast motion' },
  { id: 'bun', cmd: 'bun add goey-toast motion' },
]

function InstallTabs() {
  const [pm, setPm] = useState('npm')
  const c = useCopy()
  const cmd = PMS.find((p) => p.id === pm)!.cmd
  return (
    <div className="pm">
      <div className="pm-tabs" role="tablist" aria-label="Package manager">
        {PMS.map((p) => (
          <button key={p.id} type="button" role="tab" aria-selected={pm === p.id} className="pm-tab" data-active={pm === p.id} onClick={() => setPm(p.id)}>
            {p.id}
          </button>
        ))}
        <button type="button" className="pm-copy" onClick={() => c.copy(cmd)}>{c.copied ? 'Copied' : 'Copy'}</button>
      </div>
      <pre className="pm-cmd"><code>{cmd}</code></pre>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Sections                                                            */
/* ------------------------------------------------------------------ */

interface Section {
  id: string
  group: 'Start' | 'Toasts' | 'API' | 'Styling'
  title: string
  lede?: ReactNode
  body: () => ReactNode
  /** New in 1.0: marked in the heading, sidebar and rail. */
  isNew?: boolean
}

const SECTIONS: Section[] = [
  {
    id: 'quick-start',
    group: 'Start',
    title: 'Quick start',
    lede: 'Install the package, drop one toaster at the root of your app, then call gooeyToast from anywhere.',
    body: () => (
      <>
        <div className="step"><span className="step-num">1</span><h3 id="install" className="doc-h3 doc-h3--step">Install</h3></div>
        <InstallTabs />
        <p>
          Requires <Inline>react</Inline>, <Inline>react-dom</Inline>, and <Inline>motion</Inline> as peer dependencies. Styles ship with the JS import, so there is no stylesheet to add.
        </p>
        <div className="step"><span className="step-num">2</span><h3 id="add-the-toaster" className="doc-h3 doc-h3--step">Add the toaster and fire a toast</h3></div>
        <p>
          Add the <Inline>GooeyToaster</Inline> provider and call <Inline>gooeyToast</Inline> from anywhere.
        </p>
        <div className="run-row">
          <CodeBlock code={`import { GooeyToaster, gooeyToast } from 'goey-toast'

function App() {
  return (
    <>
      <GooeyToaster position="bottom-right" />
      <button onClick={() => gooeyToast.success('Saved!')}>
        Save
      </button>
    </>
  )
}`} />
          <div className="run-card">
            <span className="run-pill"><span className="run-dot" />Saved</span>
            <button type="button" className="run-btn" onClick={() => gooeyToast.success('Saved!', DEMO_DEFAULTS)}>Run it</button>
          </div>
        </div>
        <div className="tip">
          <span className="tip-label">Tip</span>
          <span>Toasts are elevated by default; pass <Inline>{'elevated={false}'}</Inline> for the flat look. Every color is a CSS variable.</span>
        </div>
      </>
    ),
  },
  {
    id: 'shadcn',
    group: 'Start',
    title: 'shadcn/ui',
    body: () => (
      <>
        <p>
          Install as a shadcn component with a single command. This adds a thin wrapper to your <Inline>components/ui</Inline> directory and auto-installs dependencies.
        </p>
        <CodeBlock code={`npx shadcn@latest add https://goey-toast.vercel.app/r/goey-toaster.json`} />
        <p>Then use it in your layout:</p>
        <CodeBlock code={`import { GooeyToaster } from "@/components/ui/goey-toaster"
import { gooeyToast } from "@/components/ui/goey-toaster"

export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        {children}
        <GooeyToaster />
      </body>
    </html>
  )
}

// Trigger from anywhere
gooeyToast.success("Saved!")`} />
        <p>
          The wrapper maps goey-toast's <Inline>--gooey-*</Inline> CSS variables to your shadcn tokens (<Inline>--popover</Inline>, <Inline>--border</Inline>, <Inline>--muted-foreground</Inline>, ...), so toasts follow the <Inline>.dark</Inline> class automatically. It defaults to <Inline>theme="system"</Inline>, and every other <Inline>GooeyToaster</Inline> prop passes through.
        </p>
        <p>
          To change the mapping, edit the <Inline>GOOEY_SHADCN_CSS</Inline> block in the installed file. If your project uses older shadcn tokens that hold bare HSL triplets, wrap each one with <Inline>hsl()</Inline>:
        </p>
        <CodeBlock code={`--gooey-fill: hsl(var(--popover));
--gooey-border: hsl(var(--border));
--gooey-description: hsl(var(--muted-foreground));`} />
      </>
    ),
  },
  {
    id: 'ai-agents',
    group: 'Start',
    title: 'AI agents & skills',
    body: () => (
      <>
        <p>
          Teach your coding agent (Claude Code, Cursor, etc.) how to install and use goey-toast with a bundled <Inline>SKILL.md</Inline>. Install it from the{' '}
          <a href="https://www.skills.sh/" target="_blank" rel="noreferrer">skills.sh</a> registry:
        </p>
        <CodeBlock code={`npx skills add anl331/goey-toast`} />
        <p>Or drop the skill into your project from the package itself:</p>
        <CodeBlock code={`npx goey-toast add-skill            # -> .claude/skills/goey-toast/SKILL.md
npx goey-toast add-skill --agents   # also write an AGENTS.md pointer
npx goey-toast add-skill --dir .cursor/skills/goey-toast`} />
        <p>
          The agent then knows the API and the required <Inline>&lt;GooeyToaster /&gt;</Inline> mount (styles ship with the JS import), so it writes correct toast code on the first try.
        </p>
      </>
    ),
  },
  {
    id: 'types',
    group: 'Toasts',
    title: 'Types',
    body: () => (
      <>
        <CodeBlock code={`gooeyToast('Hello')                    // default (neutral)
gooeyToast.success('Saved!')           // green
gooeyToast.error('Failed')             // red
gooeyToast.warning('Careful')          // yellow
gooeyToast.info('FYI')                 // blue`} />
        <Try>
          <button type="button" onClick={() => gooeyToast('Notification received', DEMO_DEFAULTS)}>Default</button>
          <button type="button" onClick={() => gooeyToast.success('Changes Saved', DEMO_DEFAULTS)}>Success</button>
          <button type="button" onClick={() => gooeyToast.error('Something went wrong', DEMO_DEFAULTS)}>Error</button>
          <button type="button" onClick={() => gooeyToast.warning('Storage is almost full', DEMO_DEFAULTS)}>Warning</button>
          <button type="button" onClick={() => gooeyToast.info('New update available', DEMO_DEFAULTS)}>Info</button>
        </Try>
      </>
    ),
  },
  {
    id: 'description-action',
    group: 'Toasts',
    title: 'Description & action',
    body: () => (
      <>
        <H3 id="description">Description</H3>
        <p>
          Pass a string or any <Inline>ReactNode</Inline> as the description to expand the toast into a blob.
        </p>
        <CodeBlock code={`gooeyToast.error('Payment failed', {
  description: 'Your card was declined.',
})

// Custom component as body
gooeyToast.success('Deployed', {
  description: (
    <div>
      <strong>Production</strong>
      <span>main @ 3f8a2c1</span>
    </div>
  ),
})`} />
        <Try>
          <button type="button" onClick={() => gooeyToast.warning('Your session is about to expire', { ...DEMO_DEFAULTS, description: "You've been inactive for 25 minutes. Please save your work or your session will end automatically." })}>Warning + Description</button>
          <button type="button" onClick={() => gooeyToast.error('Connection lost', { ...DEMO_DEFAULTS, description: 'Unable to reach the server. Check your internet connection and try again.' })}>Error + Description</button>
        </Try>
        <H3 id="action-button">Action button</H3>
        <p>
          Add <Inline>successLabel</Inline> for a pill morph-back animation on click.
        </p>
        <CodeBlock code={`gooeyToast.info('Share link ready', {
  description: 'Your link has been generated.',
  action: {
    label: 'Copy to Clipboard',
    onClick: () => navigator.clipboard.writeText(url),
    successLabel: 'Copied!',   // optional morph-back
  },
})`} />
        <Try>
          <button type="button" onClick={() => gooeyToast.error('Payment failed', { ...DEMO_DEFAULTS, description: 'Your card ending in 4242 was declined. Please update your payment method to continue.', action: { label: 'Update Payment', onClick: () => gooeyToast.success('Redirecting...', DEMO_DEFAULTS) } })}>Error + Action</button>
          <button type="button" onClick={() => gooeyToast.info('Share link ready', { ...DEMO_DEFAULTS, description: 'Your share link has been generated and is ready to copy.', action: { label: 'Copy to Clipboard', onClick: () => navigator.clipboard?.writeText('https://example.com/share/abc123'), successLabel: 'Copied!' } })}>Action + Success Pill</button>
        </Try>
      </>
    ),
  },
  {
    id: 'promise',
    group: 'Toasts',
    title: 'Promise & upload',
    body: () => (
      <>
        <H3 id="promise-toasts">Promise toasts</H3>
        <p>Automatically transitions from loading to success/error when the promise resolves.</p>
        <CodeBlock code={`gooeyToast.promise(saveData(), {
  loading: 'Saving...',
  success: 'Changes saved',
  error: 'Something went wrong',
  description: {
    success: 'All changes have been synced.',
    error: 'Please try again later.',
  },
  action: {
    error: {
      label: 'Retry',
      onClick: () => retry(),
    },
  },
})`} />
        <Try>
          <button type="button" onClick={() => gooeyToast.promise(sleep(2000), { ...DEMO_DEFAULTS, loading: 'Saving...', success: 'Changes Saved', error: 'Something went wrong' })}>Promise + Success (pill)</button>
          <button type="button" onClick={() => gooeyToast.promise(failAfter(2000), { ...DEMO_DEFAULTS, loading: 'Saving...', success: 'Changes Saved', error: 'Something went wrong' })}>Promise + Error (pill)</button>
          <button type="button" onClick={() => gooeyToast.promise(sleep(2000), { ...DEMO_DEFAULTS, loading: 'Processing...', success: 'All done!', error: 'Failed', description: { success: 'Your data has been processed and saved successfully.' } })}>Promise + Success (expanded)</button>
        </Try>
        <H3 id="upload-progress" isNew>Upload progress</H3>
        <p>
          Start a promise toast for the upload and keep its id. Feed it <Inline>gooeyToast.update(id, {'{ progress }'})</Inline> with a number from 0 to 1: while the toast is loading, a mint liquid fills the pill from left to right and the percentage shows after the title. When the promise settles, the liquid drains away and the toast turns into success or error as usual. The playground's “Upload progress” example does exactly this.
        </p>
        <UploadProgressVisual />
        <CodeBlock code={`const id = gooeyToast.promise(upload.done, {
  loading: 'Uploading report.pdf',
  success: 'Upload complete',
  error: 'Upload failed',
  description: {
    success: 'report.pdf uploaded.',
  },
})

upload.onProgress((fraction) => {
  gooeyToast.update(id, { progress: fraction }) // 0–1
})`} />
      </>
    ),
  },
  {
    id: 'presets',
    group: 'Toasts',
    title: 'Notification presets',
    isNew: true,
    lede: <>Ready-made toasts for common notifications, one method each. Every method returns the toast id, and every button closes the toast after running its callback.</>,
    body: () => (
      <>
        <p>
          <Inline>call</Inline> and <Inline>permission</Inline> stay open until acted on; <Inline>message</Inline>, <Inline>share</Inline> and <Inline>appUpdate</Inline> stay 8s; the rest use the normal timer. <Inline>call</Inline>, <Inline>share</Inline>, <Inline>appUpdate</Inline> and <Inline>steps</Inline> show no countdown bar. Pass <Inline>duration</Inline> (ms, or <Inline>Infinity</Inline>) to change it. Avatars take an image URL or initials. Option types (<Inline>GooeyMessageOptions</Inline>, <Inline>GooeyCallOptions</Inline>, …) are exported.
        </p>
        <PresetsVisual />
        <H3 id="preset-message" isNew>Message</H3>
        <CodeBlock code={`gooeyToast.message({
  from: 'Maya Chen',
  text: 'Can we push the review to 3:30?',
  time: '2m',
  onReply,
  onMarkRead,
})`} />
        <H3 id="preset-call" isNew>Call</H3>
        <CodeBlock code={`gooeyToast.call({
  title: 'Design sync',
  people: [{ name: 'Ana' }, { name: 'Leo' }, { name: 'Sam' }, { name: 'Kim' }],
  live: startedAt, // Date: shows a live m:ss timer
  onJoin,
  onDecline,
})`} />
        <H3 id="preset-share" isNew>Share</H3>
        <CodeBlock code={`gooeyToast.share({
  from: 'Ana',
  note: 'Notes inside.',
  file: { name: 'Q3 report.pdf', size: '2.4 MB', meta: '12 pages' },
  onOpen,
})`} />
        <H3 id="preset-connection" isNew>Connection</H3>
        <p>An offline pill with an optional retry countdown in its <Inline>titleMeta</Inline>; flip it to “Back online” when the connection returns.</p>
        <CodeBlock code={`const id = gooeyToast.connection({ retryIn: 4 })
// later
gooeyToast.connection.online(id, { synced: 3 })`} />
        <H3 id="preset-app-update" isNew>App update</H3>
        <p>Called <Inline>appUpdate</Inline> because <Inline>gooeyToast.update(id, options)</Inline> already exists. The version shows next to the title via <Inline>titleMeta</Inline>.</p>
        <CodeBlock code={`gooeyToast.appUpdate({
  version: '2.4',
  notes: ['Faster sync', 'Dark mode', '12 bug fixes'],
  detail: '18 MB · takes about a minute',
  onRestart,
  onLater,
})`} />
        <H3 id="preset-permission" isNew>Permission</H3>
        <CodeBlock code={`gooeyToast.permission({
  title: 'Turn on notifications',
  text: 'Get a ping when you are mentioned.',
  onAllow,
  onDeny,
})`} />
        <H3 id="preset-payment" isNew>Payment</H3>
        <CodeBlock code={`gooeyToast.payment({
  amount: 1240,
  currency: 'USD',
  from: 'Northwind Studio',
  receipt: { id: 'INV-2041', method: 'Visa ••4242', href: '/receipts/2041' },
})`} />
        <H3 id="preset-achievement" isNew>Achievement &amp; confetti</H3>
        <p>
          Confetti pops from behind the badge as the card opens, once, and never under reduced motion. <Inline>confetti</Inline> takes <Inline>true</Inline> (the default palette, <Inline>--gooey-confetti-1</Inline> to <Inline>5</Inline>), one colour, an array of colours to cycle, or <Inline>false</Inline>.
        </p>
        <CodeBlock code={`gooeyToast.achievement({
  title: '7-day streak',
  text: 'You wrote every day this week.',
  badge: 7,
  days: [true, true, true, true, true, true, true],
  best: 12,
})

gooeyToast.achievement({ title: 'Level up', confetti: ['#ff0066', '#ffd400'] })`} />
        <H3 id="preset-steps" isNew>Steps</H3>
        <CodeBlock code={`gooeyToast.steps({
  title: 'Set up workspace',
  steps: [
    { label: 'Create your account', done: true },
    { label: 'Invite your team' },
  ],
  onStart: (i) => {},
})`} />
        <Try>
          <button type="button" onClick={() => gooeyToast.message({ ...DEMO_PRESET, from: 'Maya Chen', text: 'Can we push the review to 3:30?', time: '2m', onReply: noop })}>Message</button>
          <button type="button" onClick={() => gooeyToast.call({ ...DEMO_PRESET, title: 'Design sync', people: [{ name: 'Ana Ruiz' }, { name: 'Leo Park' }, { name: 'Sam Rivera' }, { name: 'Kim Lee' }], live: new Date(Date.now() - 4 * 60_000), duration: 10_000, onJoin: noop, onDecline: noop })}>Call</button>
          <button type="button" onClick={() => gooeyToast.share({ ...DEMO_PRESET, from: 'Ana', note: 'Notes inside.', file: { name: 'Q3 report.pdf', size: '2.4 MB', meta: '12 pages' }, onOpen: noop })}>Share</button>
          <button type="button" onClick={() => { const id = gooeyToast.connection({ retryIn: 3 }); setTimeout(() => gooeyToast.connection.online(id, { synced: 3 }), 3600) }}>Offline → online</button>
          <button type="button" onClick={() => gooeyToast.appUpdate({ ...DEMO_PRESET, version: '2.4', notes: ['Faster sync', 'Dark mode', '12 bug fixes'], detail: '18 MB · takes about a minute', onRestart: noop, onLater: noop })}>App update</button>
          <button type="button" onClick={() => gooeyToast.permission({ ...DEMO_PRESET, title: 'Turn on notifications', text: 'Get a ping when you are mentioned.', duration: 10_000, onAllow: noop, onDeny: noop })}>Permission</button>
          <button type="button" onClick={() => gooeyToast.payment({ ...DEMO_PRESET, amount: 1240, currency: 'USD', from: 'Northwind Studio', receipt: { id: 'INV-2041', method: 'Visa ••4242' } })}>Payment</button>
          <button type="button" onClick={() => gooeyToast.achievement({ ...DEMO_PRESET, title: '7-day streak', text: 'You wrote every day this week.', badge: 7, days: [true, true, true, true, true, true, true], best: 12 })}>Achievement</button>
          <button type="button" onClick={() => gooeyToast.steps({ ...DEMO_PRESET, title: 'Set up workspace', steps: [{ label: 'Create your account', done: true }, { label: 'Invite your team' }, { label: 'Connect a calendar' }], onStart: noop })}>Steps</button>
        </Try>
        <H3 id="title-meta" isNew>titleMeta</H3>
        <p>
          Any toast can carry a small muted label right after its title, inside the pill. It never shrinks: a long title ellipsizes first. Change it with <Inline>update()</Inline>; it's included in the screen reader announcement. Colour: <Inline>--gooey-title-meta</Inline>.
        </p>
        <TitleMetaDocVisual />
        <CodeBlock code={`const id = gooeyToast.info('Syncing', { titleMeta: '3 of 12' })
gooeyToast.update(id, { titleMeta: '7 of 12' })`} />
      </>
    ),
  },
  {
    id: 'progress-bar',
    group: 'Toasts',
    title: 'Progress bar',
    body: () => (
      <>
        <p>
          Show a countdown bar that visualizes how long the toast stays open. On by default; turn it off per toast or globally with <Inline>{'showProgress={false}'}</Inline>.
        </p>
        <CodeBlock code={`// Per toast
gooeyToast.success('Saved', {
  description: 'Your changes have been synced.',
  showProgress: true,
})

// Globally
<GooeyToaster showProgress />`} />
        <p>
          The bar starts when the toast expands, pauses while you hover it, and runs out as the toast collapses. It only shows for toasts that have a body (a <Inline>description</Inline> or an <Inline>action</Inline>); compact pill toasts have nothing to count down. The per-toast value overrides the global one. Colors follow the <Inline>--gooey-progress-*</Inline> variables.
        </p>
        <Try>
          <button type="button" onClick={() => gooeyToast.success('Saved', { ...DEMO_DEFAULTS, showProgress: true, description: 'Hover me to pause the countdown.' })}>Progress + Description</button>
          <button type="button" onClick={() => gooeyToast.info('Share link ready', { ...DEMO_DEFAULTS, showProgress: true, description: 'Your share link is ready to copy.', action: { label: 'Copy', onClick: () => navigator.clipboard?.writeText('https://example.com/share/abc123'), successLabel: 'Copied!' } })}>Progress + Action</button>
        </Try>
      </>
    ),
  },
  {
    id: 'timings',
    group: 'Toasts',
    title: 'Timings',
    body: () => (
      <>
        <p>
          Control how long toasts stay visible with the <Inline>timing</Inline> option.
        </p>
        <Table head={['Property', 'Type', 'Default', 'Description']} rows={[['displayDuration', 'number', '4000', 'Milliseconds toast stays visible']]} />
      </>
    ),
  },
  {
    id: 'toaster-props',
    group: 'API',
    title: 'Toaster props',
    body: () => (
      <>
        <p>
          6 positions supported. Right-side positions auto-mirror the blob horizontally. Center positions use a symmetric morph where the body grows outward from the pill.
        </p>
        <CodeBlock code={`<GooeyToaster position="top-center" />`} />
        <Table
          head={['Prop', 'Type', 'Default', 'Description']}
          rows={[
            ['position', 'string', "'bottom-right'", '6 positions: top-left, top-center, top-right, bottom-left, bottom-center, bottom-right'],
            ['duration', 'number', '—', 'Default display duration (ms)'],
            ['gap', 'number', '14', 'Gap between stacked toasts'],
            ['offset', 'number | string', "'24px'", 'Distance from screen edge'],
            ['theme', "'light' | 'dark' | 'system'", "'light'", "Color theme; 'system' follows prefers-color-scheme and updates live"],
            ['spring', 'boolean', 'true', 'Enable spring/bounce animations globally'],
            ['bounce', 'number', '0.4', 'Spring intensity: 0.05 (subtle) to 0.8 (dramatic)'],
            ['closeOnEscape', 'boolean', 'true', 'Dismiss most recent toast on Escape key press'],
            ['showProgress', 'boolean', 'true', 'Show countdown progress bar on all toasts'],
            ['maxQueue', 'number', 'Infinity', 'Maximum number of toasts in the waiting queue'],
            ['queueOverflow', "'drop-oldest' | 'drop-newest'", "'drop-oldest'", 'Behavior when queue exceeds maxQueue'],
            ['swipeToDismiss', 'boolean', 'true', 'Enable swipe-to-dismiss touch gestures on mobile'],
            ['preset', 'AnimationPresetName', '—', 'Named animation preset (smooth, bouncy, subtle, snappy)'],
            ['showTimestamp', 'boolean', 'true', 'Show/hide timestamp on all toasts globally'],
            ['closeButton', "boolean | 'top-left' | 'top-right'", 'false', 'Show close button on hover'],
            [fresh('elevated'), 'boolean', 'true', 'Elevated finish (sheen, deeper shadow, beveled dot, raised buttons); false for flat'],
            ['dir', "'ltr' | 'rtl'", "'ltr'", 'Layout direction'],
            ['sound', 'boolean | string | Record', 'true', 'true = built-in tone per type; string = audio file URL for every type; object = per-type URLs with an optional default fallback'],
            ['soundVolume', 'number', '0.4', 'Sound volume from 0 to 1'],
          ]}
        />
      </>
    ),
  },
  {
    id: 'options',
    group: 'API',
    title: 'Options',
    body: () => (
      <Table
        head={['Option', 'Type', 'Description']}
        rows={[
          ['description', 'ReactNode', 'Body content (string or component)'],
          ['action', 'GooeyToastAction', 'Action button config'],
          ['icon', 'ReactNode', 'Custom icon override'],
          [fresh('titleMeta'), 'string', <>Small muted label right after the title, inside the pill (e.g. <code>"v2.4"</code>). It never shrinks; a long title ellipsizes first. Settable via <code>update()</code></>],
          ['duration', 'number', 'Display duration in ms'],
          ['id', 'string | number', 'Unique toast identifier'],
          ['classNames', 'GooeyToastClassNames', 'CSS class overrides'],
          ['fillColor', 'string', 'Background color of the blob'],
          ['borderColor', 'string', 'Border color of the blob'],
          ['borderWidth', 'number', 'Border width in px (default 1.5)'],
          ['timing', 'GooeyToastTimings', 'Animation timing overrides'],
          ['spring', 'boolean', 'Enable spring/bounce animations (default true)'],
          ['bounce', 'number', 'Spring intensity: 0.05 (subtle) to 0.8 (dramatic), default 0.4'],
          ['showProgress', 'boolean', 'Show countdown progress bar on this toast (toasts with a body only)'],
          ['sound', 'boolean | string | Record', 'Override the global sound for this toast: true, false, a URL, or a per-type map'],
          ['showTimestamp', 'boolean', <>Show/hide timestamp on this toast; when omitted, inherits <code>GooeyToaster.showTimestamp</code> (default <code>true</code>)</>],
          ['preset', 'AnimationPresetName', 'Named animation preset (smooth, bouncy, subtle, snappy)'],
          ['onDismiss', '(id: string | number) => void', 'Callback fired when toast is dismissed (any reason)'],
          ['onAutoClose', '(id: string | number) => void', 'Callback fired only when toast auto-closes (timer)'],
        ]}
      />
    ),
  },
  {
    id: 'methods',
    group: 'API',
    title: 'Methods',
    body: () => (
      <>
        <p>
          Beyond the basic <Inline>gooeyToast()</Inline> and type methods, the following methods are available for managing toasts programmatically.
        </p>
        <Table
          head={['Method', 'Signature', 'Description']}
          rows={[
            ['gooeyToast.dismiss', '(id?: string | number) => void', 'Dismiss a specific toast by ID, or all toasts if no ID'],
            ['gooeyToast.dismiss', '(filter: DismissFilter) => void', 'Dismiss all toasts matching a type filter'],
            ['gooeyToast.update', '(id, options: GooeyToastUpdateOptions) => void', "Update an active toast's title, description, type, action, or upload progress in place"],
          ]}
        />
        <H3 id="dismiss-filter">DismissFilter</H3>
        <CodeBlock code={`interface DismissFilter {
  type: GooeyToastType | GooeyToastType[]
}

// Dismiss all error toasts
gooeyToast.dismiss({ type: 'error' })

// Dismiss all error and warning toasts
gooeyToast.dismiss({ type: ['error', 'warning'] })`} />
        <H3 id="update-options">GooeyToastUpdateOptions</H3>
        <CodeBlock code={`interface GooeyToastUpdateOptions {
  title?: string
  description?: ReactNode
  type?: GooeyToastType
  action?: GooeyToastAction
  icon?: ReactNode | null
  showTimestamp?: boolean
  progress?: number // 0–1: liquid fill on a loading (promise) toast
  titleMeta?: string // the small label after the title
}

// Update a toast in place
const id = gooeyToast.success('Uploading...')
gooeyToast.update(id, {
  title: 'Upload complete!',
  type: 'success',
  description: 'File has been processed.',
})`} />
      </>
    ),
  },
  {
    id: 'theming',
    group: 'Styling',
    title: 'Theming & dark mode',
    body: () => (
      <>
        <p>
          Set the color theme with the <Inline>theme</Inline> prop on <Inline>GooeyToaster</Inline>. It defaults to <Inline>'light'</Inline>.
        </p>
        <CodeBlock code={`<GooeyToaster theme="light" />    // default
<GooeyToaster theme="dark" />     // always dark
<GooeyToaster theme="system" />   // follows prefers-color-scheme`} />
        <p>
          <Inline>'system'</Inline> follows the OS color scheme and updates live when it changes. Theme changes also restyle toasts that are already on screen, not just new ones, so you can switch themes at any time.
        </p>
        <H3 id="next-themes">With next-themes</H3>
        <p>Pass the resolved theme so the toaster follows your app's toggle:</p>
        <CodeBlock code={`'use client'
import { useTheme } from 'next-themes'
import { GooeyToaster } from 'goey-toast'

export function Toaster() {
  const { resolvedTheme } = useTheme()
  return <GooeyToaster theme={resolvedTheme === 'dark' ? 'dark' : 'light'} />
}`} />
        <p>If you only need to match the OS preference, the simpler option needs no hook:</p>
        <CodeBlock code={`<GooeyToaster theme="system" />`} />
        <p>
          Need exact brand colors instead of the built-in light and dark palettes? See <Inline>CSS variables</Inline> below.
        </p>
      </>
    ),
  },
  {
    id: 'elevated',
    group: 'Styling',
    title: 'Elevated',
    isNew: true,
    body: () => (
      <>
        <p>
          Toasts are elevated by default: a soft white-to-cream sheen, a deeper layered shadow, a beveled icon dot and raised solid buttons, in both themes. For the flat look (no sheen, a lighter shadow, plain dot and buttons), opt out with <Inline>{'elevated={false}'}</Inline>.
        </p>
        <FlatVsElevatedVisual />
        <CodeBlock code={`// Default: elevated
<GooeyToaster />

// Flat
<GooeyToaster elevated={false} />`} />
        <Table head={['Prop', 'Type', 'Default', 'Description']} rows={[['elevated', 'boolean', 'true', 'Elevated finish: soft white-to-cream sheen, deeper layered shadow, beveled icon dot, raised buttons. Set false for the flat look']]} />
        <p>Colors still come from the <Inline>--gooey-*</Inline> variables, so the finish follows your theme.</p>
      </>
    ),
  },
  {
    id: 'css-variables',
    group: 'Styling',
    title: 'CSS variables',
    body: () => (
      <>
        <p>
          Every color is a public CSS variable. Declare any of them anywhere in the tree (<Inline>:root</Inline>, <Inline>.dark</Inline>, a parent element) and your value wins over the built-in one. Anything you leave out keeps its default.
        </p>
        <Table
          head={['Variable', 'Controls']}
          rows={[
            ['--gooey-fill', 'Toast background (blob and close button)'],
            ['--gooey-border', 'Border color'],
            ['--gooey-border-width', 'Border width'],
            [fresh('--gooey-title-text'), 'Title text'],
            ['--gooey-title-{default,\u200Bsuccess,\u200Berror,\u200Bwarning,\u200Binfo,\u200Bloading}', 'Icon dot color per phase'],
            ['--gooey-description', 'Description text'],
            ['--gooey-timestamp', 'Timestamp text'],
            ['--gooey-action-{default,\u200Bsuccess,\u200Berror,\u200Bwarning,\u200Binfo}-{bg,\u200Bfg,\u200Bbg-hover,\u200Bbg-active}', 'Action button colors per phase'],
            ['--gooey-progress-{default,\u200Bsuccess,\u200Berror,\u200Bwarning,\u200Binfo}', 'Progress bar color per phase'],
            ['--gooey-progress-track', 'Progress bar track'],
            [fresh('--gooey-liquid'), 'Upload progress liquid color'],
            ['--gooey-liquid-text', 'Upload progress percentage text'],
            [fresh('--gooey-title-meta'), 'The titleMeta label (defaults to the type colour)'],
            [fresh('--gooey-confetti-{1..5}'), 'Achievement confetti palette'],
            ['--gooey-close-fg', 'Close button icon color'],
          ]}
        />
        <H3 id="override-root-dark">Override in :root and .dark</H3>
        <CodeBlock code={`:root {
  --gooey-fill: #ffffff;
  --gooey-border: #e5e7eb;
  --gooey-title-text: #111827;
  --gooey-description: #6b7280;
}

.dark {
  --gooey-fill: #18181b;
  --gooey-border: #27272a;
  --gooey-title-text: #fafafa;
  --gooey-description: #a1a1aa;
}`} />
        <H3 id="tailwind-tokens">Tailwind / shadcn tokens</H3>
        <p>
          Map the variables to your design tokens once. They follow the <Inline>.dark</Inline> class, so no <Inline>theme</Inline> prop is needed.
        </p>
        <CodeBlock code={`.gooey-wrapper {
  --gooey-fill: var(--popover);
  --gooey-border: var(--border);
  --gooey-border-width: 1px;
  --gooey-title-text: var(--popover-foreground);
  --gooey-description: var(--muted-foreground);
}`} />
        <p>
          The <Inline>fillColor</Inline>, <Inline>borderColor</Inline> and <Inline>borderWidth</Inline> toast options still work and take precedence over the variables for that toast. Windows High Contrast (forced-colors) mode is handled with system colors.
        </p>
        <p>
          Note: variables cover colors. Non-color utility classes passed via <Inline>classNames</Inline> (such as <Inline>rounded-*</Inline> or <Inline>p-*</Inline>) may still lose to the library's CSS depending on import order and Tailwind v4 layers.
        </p>
      </>
    ),
  },
  {
    id: 'custom-styling',
    group: 'Styling',
    title: 'Custom styling',
    body: () => (
      <>
        <p>
          Override styles for any part of the toast with <Inline>classNames</Inline>.
        </p>
        <CodeBlock code={`gooeyToast.success('Styled!', {
  fillColor: '#1a1a2e',
  borderColor: '#333',
  borderWidth: 2,
  classNames: {
    wrapper: 'my-wrapper',
    title: 'my-title',
    description: 'my-desc',
    actionButton: 'my-btn',
  },
})`} />
        <Try>
          <button type="button" onClick={() => gooeyToast.success('Styled!', { ...DEMO_DEFAULTS, fillColor: '#1a1a2e', borderColor: '#333', borderWidth: 2, description: 'Custom fill and border styling.' })}>Try Custom Style</button>
        </Try>
        <Table
          head={['Key', 'Target']}
          rows={[
            ['wrapper', 'Outer container'],
            ['content', 'Content area'],
            ['header', 'Icon + title row'],
            ['title', 'Title text'],
            ['icon', 'Icon wrapper'],
            ['description', 'Body text'],
            ['actionWrapper', 'Button container'],
            ['actionButton', 'Action button'],
          ]}
        />
      </>
    ),
  },
  {
    id: 'sounds',
    group: 'Styling',
    title: 'Sounds',
    body: () => (
      <>
        <p>
          Sounds are on by default (built-in tones; pass <Inline>{'sound={false}'}</Inline> to turn them off). Set <Inline>sound</Inline> once on <Inline>GooeyToaster</Inline> in your root layout and every toast in the app uses it, with no per-toast config needed.
        </p>
        <H3 id="sound-files">Your own sound files (set it once)</H3>
        <CodeBlock code={`// app/layout.tsx (or your root component)
<GooeyToaster
  sound={{
    success: '/sounds/success.mp3',
    error: '/sounds/error.mp3',
    warning: '/sounds/warning.mp3',
    info: '/sounds/info.mp3',
    default: '/sounds/default.mp3',
  }}
  soundVolume={0.5}
/>

// Anywhere else: no sound option needed
gooeyToast.success('Saved')   // plays /sounds/success.mp3
gooeyToast.error('Failed')    // plays /sounds/error.mp3`} />
        <p>
          Put the files in your <Inline>public/</Inline> folder. Each toast type plays its own file. The <Inline>default</Inline> key is the fallback for any type you leave out. The lookup order is <Inline>map[type] ?? map.default ?? built-in tone</Inline>. If a file fails to load or decode, the built-in tone plays instead.
        </p>
        <H3 id="built-in-tones">Built-in tones</H3>
        <p>
          Pass <Inline>true</Inline> to use tones synthesized with the Web Audio API: no audio files, no extra dependencies, one distinct tone per toast type.
        </p>
        <CodeBlock code={`<GooeyToaster sound soundVolume={0.5} />   // soundVolume: 0 to 1, default 0.4`} />
        <H3 id="one-file">One file for every type</H3>
        <CodeBlock code={`<GooeyToaster sound="/sounds/notify.mp3" />`} />
        <H3 id="per-toast-sound">Per-toast override</H3>
        <p>
          The per-toast <Inline>sound</Inline> option beats the global setting. It accepts the same values: <Inline>true</Inline>, <Inline>false</Inline>, a URL, or a per-type map.
        </p>
        <CodeBlock code={`gooeyToast.error('Upload failed', { sound: false })              // silent
gooeyToast.success('Saved', { sound: true })                     // built-in tone
gooeyToast.success('Saved', { sound: '/sounds/ding.mp3' })       // custom file
gooeyToast.info('Heads up', { sound: { info: '/sounds/ping.mp3' } })`} />
        <H3 id="preloading">Preloading</H3>
        <p>
          Files set on <Inline>GooeyToaster</Inline> are fetched as soon as it mounts, so the first toast plays instantly. Files used only per toast are fetched on first use and cached per URL; preload those to make their first play instant too.
        </p>
        <CodeBlock code={`import { preloadGooeySounds } from 'goey-toast'

preloadGooeySounds(['/sounds/success.mp3', '/sounds/error.mp3'])`} />
        <H3 id="good-to-know">Good to know</H3>
        <ul className="doc-list">
          <li>Sound files must be same-origin or served with CORS headers.</li>
          <li>Browsers block audio until the user has interacted with the page. Until then, sounds are skipped silently.</li>
          <li>Loading toasts are silent. Promise toasts play the sound of the resolved state (success or error).</li>
          <li><Inline>gooeyToast.update</Inline> plays the new type's sound when the type changes.</li>
          <li>Plays are throttled to one per 80ms and skipped while the tab is hidden.</li>
        </ul>
        <Try>
          <button type="button" onClick={() => gooeyToast.success('Built-in tone', { ...DEMO_DEFAULTS, sound: true })}>Success + Sound</button>
          <button type="button" onClick={() => gooeyToast.error('Built-in tone', { ...DEMO_DEFAULTS, sound: true })}>Error + Sound</button>
          <button type="button" onClick={() => gooeyToast.promise(sleep(1500), { ...DEMO_DEFAULTS, sound: true, loading: 'Saving...', success: 'Saved', error: 'Failed' })}>Promise + Sound</button>
        </Try>
      </>
    ),
  },
  {
    id: 'spring',
    group: 'Styling',
    title: 'Spring animation',
    body: () => (
      <>
        <p>
          Disable the spring/bounce effect for a cleaner, more subtle animation style. Set per-toast or globally on the Toaster.
        </p>
        <CodeBlock code={`// Per-toast
gooeyToast.success('Saved', {
  description: 'Your changes have been synced.',
  spring: false,
})

// Global default
<GooeyToaster spring={false} />`} />
        <p>
          When <Inline>spring</Inline> is <Inline>false</Inline>, all spring-based animations (landing squish, blob morph, pill resize, header squish) use smooth ease-in-out curves instead. Error shake still works regardless. Per-toast values override the global setting.
        </p>
        <Try>
          <button type="button" onClick={() => gooeyToast.success('Smooth save', { ...DEMO_DEFAULTS, spring: false })}>No Spring (pill)</button>
          <button type="button" onClick={() => gooeyToast.warning('Storage warning', { ...DEMO_DEFAULTS, spring: false, description: 'You are using 95% of your available storage.' })}>No Spring (expanded)</button>
          <button type="button" onClick={() => gooeyToast.success('Bouncy save', { ...DEMO_DEFAULTS, spring: true })}>With Spring (compare)</button>
        </Try>
      </>
    ),
  },
]

const GROUPS: Section['group'][] = ['Start', 'Toasts', 'API', 'Styling']

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export function Docs() {
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(SECTIONS[0].id)
  const [subheads, setSubheads] = useState<{ id: string; text: string; isNew: boolean }[]>([])
  const [activeSub, setActiveSub] = useState<string | null>(null)
  const [navOpen, setNavOpen] = useState(false)
  const searchRef = useRef<HTMLInputElement>(null)

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return SECTIONS
    return SECTIONS.filter((s) => s.title.toLowerCase().includes(q) || s.id.includes(q) || s.group.toLowerCase().includes(q))
  }, [query])

  // "/" focuses search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (e.key === '/' && !(t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || t.isContentEditable)) {
        e.preventDefault()
        searchRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // Scrollspy for sections
  // Scrollspy: the last section / subheading whose top has passed the line
  // just under the sticky header is the active one.
  useEffect(() => {
    const LINE = 140
    let raf = 0
    const update = () => {
      raf = 0
      let current = SECTIONS[0].id
      for (const s of SECTIONS) {
        const el = document.getElementById(s.id)
        if (el && el.getBoundingClientRect().top <= LINE) current = s.id
      }
      // At the very bottom, the last section wins.
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) current = SECTIONS[SECTIONS.length - 1].id
      const sec = document.getElementById(current)
      const heads = sec ? Array.from(sec.querySelectorAll<HTMLElement>('h3[id]')) : []
      let sub: string | null = heads[0]?.id ?? null
      for (const h of heads) if (h.getBoundingClientRect().top <= LINE + 40) sub = h.id
      setActive(current)
      setSubheads((prev) => {
        const next = heads.map((h) => ({ id: h.id, text: (h.querySelector('.doc-h3-text') ?? h).textContent ?? '', isNew: h.hasAttribute('data-new') }))
        return prev.length === next.length && prev.every((p, i) => p.id === next[i].id) ? prev : next
      })
      setActiveSub(sub)
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }
    raf = requestAnimationFrame(update)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  const go = (id: string) => {
    setNavOpen(false)
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const activeSection = SECTIONS.find((s) => s.id === active)

  return (
    <main id="main" className="docs container">
      <aside className="docs-side" data-open={navOpen}>
        <button type="button" className="docs-nav-toggle" aria-expanded={navOpen} onClick={() => setNavOpen((v) => !v)}>
          <span>{activeSection?.title ?? 'Contents'}</span>
          <span aria-hidden="true">{navOpen ? '−' : '+'}</span>
        </button>
        <div className="docs-side-inner">
          <label className="docs-search">
            <SearchIcon />
            <input ref={searchRef} type="search" placeholder="Search docs" aria-label="Search docs" value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && visible[0]) go(visible[0].id) }} />
            <kbd>/</kbd>
          </label>
          <nav aria-label="Docs">
            {GROUPS.map((g) => {
              const items = visible.filter((s) => s.group === g)
              if (!items.length) return null
              return (
                <div key={g} className="docs-group">
                  <span className="docs-group-label">{g}</span>
                  {items.map((s) => (
                    <a
                      key={s.id}
                      href={`#/docs`}
                      className="docs-link"
                      data-active={active === s.id}
                      aria-current={active === s.id ? 'true' : undefined}
                      onClick={(e) => {
                        e.preventDefault()
                        go(s.id)
                      }}
                    >
                      <Label text={s.title} isNew={s.isNew} />
                    </a>
                  ))}
                </div>
              )
            })}
            {!visible.length && <p className="docs-empty">No sections match “{query}”.</p>}
          </nav>
        </div>
      </aside>

      <div className="docs-content">
        {SECTIONS.map((s, i) => (
          <section key={s.id} id={s.id} className="doc-section" aria-labelledby={`${s.id}-title`}>
            <span className="eyebrow">{s.group}</span>
            {i === 0 ? (
              <h1 id={`${s.id}-title`} className="doc-h1"><Label text={s.title} isNew={s.isNew} /></h1>
            ) : (
              <h2 id={`${s.id}-title`} className="doc-h2"><Label text={s.title} isNew={s.isNew} /></h2>
            )}
            {s.lede && <p className="doc-lede">{s.lede}</p>}
            {s.body()}
          </section>
        ))}
      </div>

      <aside className="docs-rail" aria-label="On this page">
        <span className="rail-title">On this page</span>
        <a href="#/docs" className="rail-link rail-link--section" onClick={(e) => { e.preventDefault(); go(active) }}>{activeSection && <Label text={activeSection.title} isNew={activeSection.isNew} />}</a>
        {subheads.map((h) => (
          <a key={h.id} href="#/docs" className="rail-link" data-active={activeSub === h.id} onClick={(e) => { e.preventDefault(); go(h.id) }}>
            <Label text={h.text} isNew={h.isNew} />
          </a>
        ))}
      </aside>
    </main>
  )
}

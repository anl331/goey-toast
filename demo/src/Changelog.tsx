import { useState } from 'react'
import type { ReactNode } from 'react'
import { ConfettiVisual, DotsVisual, ElevatedVisual, PresetsVisual, TitleMetaVisual, TruncateVisual } from './ChangelogVisuals'

type Tag = 'new' | 'fix' | 'breaking'
interface Item { tag: Tag; text: ReactNode; visual?: ReactNode }
interface Release { version: string; date: string; title: string; items: Item[] }

const A = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} target="_blank" rel="noreferrer">{children}</a>
)

const RELEASES: Release[] = [
  {
    version: 'v1.1.1',
    date: 'Dec 30, 2026',
    title: 'Clean exits on the right side',
    items: [
      { tag: 'fix', text: <>Right-side toasts no longer flash backwards text as they leave (<A href="https://github.com/anl331/goey-toast/pull/28">#28</A>, thanks @killian-dv)</> },
    ],
  },
  {
    version: 'v1.1.0',
    date: 'Dec 20, 2026',
    title: 'Neutral defaults & tighter shadows',
    items: [
      { tag: 'new', text: <>Neutral defaults: toasts ship in plain white and pure black with neutral grays, so they sit on any brand. Success, error, warning and info colors are unchanged. Want the old warm look? Set the <code>--gooey-*</code> variables</> },
      { tag: 'new', text: <>Tighter shadow: it sits only under the toast, never at the sides or above, with no outline ring</> },
      { tag: 'new', text: <>The <code>elevated</code> sheen fades to a neutral gray instead of cream</> },
    ],
  },
  {
    version: 'v1.0.0',
    date: 'Dec 18, 2026',
    title: '1.0: Notification presets & Motion',
    items: [
      { tag: 'breaking', text: <><strong>Breaking:</strong> the <code>framer-motion</code> peer dependency is replaced by <A href="https://motion.dev"><code>motion</code></A> <code>&gt;=11.11.12</code>, the first release that ships <code>motion/react</code></> },
      { tag: 'breaking', text: <>Upgrade: uninstall <code>framer-motion</code>, run <code>npm install motion</code>, and switch any direct imports to <code>motion/react</code> (<A href="https://motion.dev/docs/react-upgrade-guide">upgrade guide</A>)</> },
      { tag: 'new', visual: <PresetsVisual />, text: <>Nine notification presets, ready to call: <code>gooeyToast.message</code>, <code>.call</code>, <code>.share</code>, <code>.connection</code>, <code>.appUpdate</code>, <code>.permission</code>, <code>.payment</code>, <code>.achievement</code> and <code>.steps</code>. Avatars, live timers, receipts and checklists built in; every button closes the toast after its callback</> },
      { tag: 'new', visual: <TitleMetaVisual />, text: <><code>titleMeta</code>: a small muted label right after the title, inside the pill (like <code>"v2.4"</code>). It never shrinks; a long title gives way first</> },
      { tag: 'new', visual: <ConfettiVisual />, text: <>Achievements pop confetti from behind the card as it opens, once, and never under reduced motion. Pass <code>confetti</code> a color, a list of colors, or <code>false</code></> },
      { tag: 'new', text: <>New look: ink titles with a solid color dot, retuned palette, hairline edge and layered shadow that follow the goo, solid high-contrast buttons, and a fading progress bar</> },
      { tag: 'new', visual: <ElevatedVisual />, text: <>New <code>elevated</code> prop on <code>GooeyToaster</code>, on by default: a soft white-to-cream sheen, deeper layered shadow, beveled icon dot and raised buttons. Pass <code>{'elevated={false}'}</code> for the flat look</> },
      { tag: 'new', visual: <DotsVisual />, text: <>Default toasts get a neutral gray dot with a white bell, so they read as "no type" next to the colored ones (<code>--gooey-title-default</code>)</> },
      { tag: 'new', visual: <TruncateVisual />, text: <>Long titles end in "…" instead of stretching the pill</> },
      { tag: 'new', text: <>The open card is always wider than its pill, so even a long title leaves room for the goo</> },
      { tag: 'new', text: <>Closing is a spring now, with the same squash and rebound as opening, settling into the edge the toast lands on</> },
      { tag: 'new', text: <>Stacked toasts form a clean "candy deck" that peeks upward; hover to fan them out, and they leave one by one</> },
      { tag: 'new', text: <>Warning toasts use a brighter yellow dot with a small ink triangle and "!" inside, so the glyph keeps its contrast</> },
      { tag: 'new', text: <>Liquid upload progress: <code>gooeyToast.update(id, {'{ progress }'})</code> (0–1) on a promise toast fills the pill with liquid and shows a percentage</> },
      { tag: 'new', text: <>Theming: <code>--gooey-title-text</code> sets title text; <code>--gooey-title-{'{type}'}</code> now colors the icon dot</> },
      { tag: 'new', text: <>The shadcn registry wrapper now installs <code>motion</code> (<A href="https://github.com/anl331/goey-toast/pull/25">#25</A>, thanks @killian-dv)</> },
      { tag: 'fix', text: <>Screen readers now announce each toast once (it was read twice)</> },
      { tag: 'fix', text: <>Close button: always visible on touch screens, a larger hit area, and a clear keyboard focus ring</> },
      { tag: 'fix', text: <>Action buttons pass contrast in dark mode</> },
      { tag: 'fix', text: <>Hovering an expanded stack no longer overlaps cards; they sit an even 14px apart</> },
      { tag: 'fix', text: <>Pills with a text icon (initials, a "$") are centered again</> },
      { tag: 'fix', text: <>A card turning back into a pill no longer flashes its timestamp outside the pill or leaves the title slightly shrunk</> },
      { tag: 'fix', text: <>Bottom toasts no longer jump when they close</> },
      { tag: 'fix', text: <><code>displayDuration: Infinity</code> keeps the toast open (it used to close at once)</> },
      { tag: 'fix', text: <>The "+N" deck count stays inside the pill</> },
    ],
  },
  {
    version: 'v0.6.0',
    date: 'Nov 9, 2026',
    title: 'Dark Mode, Theming & Notification Sounds',
    items: [
      { tag: 'new', text: <><code>theme="system"</code> follows the OS, and theme changes now restyle toasts already on screen (fixes dark mode with next-themes, <A href="https://github.com/anl331/goey-toast/issues/22">#22</A>)</> },
      { tag: 'new', text: <>Public <code>--gooey-*</code> CSS variables for every color, so Tailwind and shadcn tokens can theme toasts; the shadcn wrapper now follows <code>.dark</code> automatically</> },
      { tag: 'new', text: <>Notification sounds, on by default: built-in tones per type, or your own files — set one map on <code>GooeyToaster</code> and every toast uses it (<code>{'sound={false}'}</code> to mute)</> },
      { tag: 'new', text: <>Progress bar now on by default; it starts when the toast expands and runs out exactly as it closes</> },
      { tag: 'fix', text: <>Windows High Contrast support, lighter hover detection, and CI on every PR</> },
    ],
  },
  {
    version: 'v0.5.0',
    date: 'Jun 8, 2026',
    title: 'AI Agent Skill & CLI',
    items: [
      { tag: 'new', text: <>Bundled Agent Skill (<code>SKILL.md</code>) so coding agents (Claude Code, Cursor, etc.) install and use goey-toast correctly — <code>npx skills add anl331/goey-toast</code> via <A href="https://www.skills.sh/">skills.sh</A></> },
      { tag: 'new', text: <>New <code>goey-toast</code> CLI: <code>npx goey-toast add-skill</code> with <code>--agents</code> and <code>--dir</code> flags, plus <code>print-skill</code></> },
      { tag: 'new', text: <>Added "AI Agents &amp; Skills" docs section to this site and the README</> },
    ],
  },
  {
    version: 'v0.4.1',
    date: 'Jun 8, 2026',
    title: 'Global Timestamp Config & Stack Hover Fixes',
    items: [
      { tag: 'new', text: <>Global <code>showTimestamp</code> prop on <code>GooeyToaster</code> to toggle timestamps for all toasts (per-toast override still wins)</> },
      { tag: 'fix', text: <>Fixed snap/flash when hovering a multi-toast stack — offsets now sync before paint for smooth eased motion</> },
      { tag: 'fix', text: <>Expanded stack transitions honor <code>prefers-reduced-motion</code></> },
      { tag: 'fix', text: <>Fixed toast title descenders (<code>g</code>, <code>y</code>, <code>p</code>, <code>q</code>) being clipped at the bottom</> },
    ],
  },
  {
    version: 'v0.4.0',
    date: 'Mar 29, 2026',
    title: 'Close Button, Timestamp Toggle & Fixes',
    items: [
      { tag: 'new', text: <>Close button with <code>closeButton</code> prop — supports <code>top-left</code> and <code>top-right</code> positions</> },
      { tag: 'new', text: <>Close button inherits toast border/fill styling with shadow fallback</> },
      { tag: 'new', text: <>Close button supports hover scale animation, dark mode, and keyboard/touch accessibility</> },
      { tag: 'new', text: <>Optional <code>showTimestamp</code> prop to show/hide timestamp per toast (default <code>true</code>)</> },
      { tag: 'new', text: <>Backward-compatible export aliases for v0.2.x users (<code>GoeyToaster</code>, <code>goeyToast</code>)</> },
      { tag: 'fix', text: <>Fixed ESM export broken in v0.3.0</> },
      { tag: 'fix', text: <>Fixed center toast positioning on mobile viewports</> },
      { tag: 'fix', text: <>Fixed toast header stretching full width regression</> },
      { tag: 'fix', text: <>Fixed swipe-to-dismiss for compact toasts</> },
      { tag: 'new', text: <>Close button and timestamp toggle added to interactive builder</> },
    ],
  },
  {
    version: 'v0.3.0',
    date: 'Feb 26, 2026',
    title: 'Accessibility, Presets, Dark Mode & More',
    items: [
      { tag: 'new', text: <>Named animation presets: <code>smooth</code>, <code>bouncy</code>, <code>subtle</code>, <code>snappy</code></> },
      { tag: 'new', text: <>Swipe-to-dismiss touch gesture support for mobile devices</> },
      { tag: 'new', text: <>ARIA live region announcements for screen reader accessibility</> },
      { tag: 'new', text: <>SSR compatibility with isomorphic <code>useLayoutEffect</code></> },
      { tag: 'new', text: <>Performance: memoized SVG morph paths and debounced height sync</> },
      { tag: 'new', text: <>Escape key dismiss with <code>closeOnEscape</code> prop (default on)</> },
      { tag: 'new', text: <>Toast update API: <code>gooeyToast.update(id, options)</code> for in-place updates (supports icon override)</> },
      { tag: 'new', text: <>Dark mode theme support via <code>theme</code> prop</> },
      { tag: 'new', text: <>Dismiss by type: <code>gooeyToast.dismiss({'{ type }'})</code> filter</> },
      { tag: 'new', text: <>Progress countdown bar with <code>showProgress</code> prop and hover pause</> },
      { tag: 'new', text: <>Re-expand on hover after progress bar completes with animation reset</> },
      { tag: 'new', text: <>Timestamp display on toasts (local time with seconds)</> },
      { tag: 'new', text: <>Max queue overflow control: <code>maxQueue</code> and <code>queueOverflow</code> props</> },
      { tag: 'new', text: <><code>onDismiss</code> and <code>onAutoClose</code> callback support</> },
      { tag: 'fix', text: <>Softer collapse bounce to prevent text clipping</> },
      { tag: 'new', text: <>Wider expanded toast body (300px min-width)</> },
      { tag: 'fix', text: <>Fixed promise toast test failures (queue state reset)</> },
      { tag: 'new', text: <>Preset selector in interactive builder</> },
    ],
  },
  {
    version: 'v0.2.1',
    date: 'Feb 24, 2026',
    title: 'Queue System & Stability',
    items: [
      { tag: 'new', text: <>Toast queue system limiting concurrent toasts to <code>visibleToasts</code> (default 3)</> },
      { tag: 'new', text: <>FIFO queue processing when slots open up</> },
      { tag: 'fix', text: <>Fixed stacked toast hover spacing and dismiss reliability</> },
      { tag: 'fix', text: <>Correct <code>sideEffects</code> in package.json for CSS tree-shaking</> },
    ],
  },
  {
    version: 'v0.2.0',
    date: 'Feb 15, 2026',
    title: 'Center Positions & Hover Interactions',
    items: [
      { tag: 'new', text: <>Center position support: <code>top-center</code> and <code>bottom-center</code></> },
      { tag: 'new', text: <>Hover pause and re-expand on collapsed toasts</> },
      { tag: 'new', text: <>New <code>bounce</code> prop for spring intensity control (0.05–0.8)</> },
      { tag: 'breaking', text: <>Simplified timing API (removed fine-tuning timing props)</> },
      { tag: 'fix', text: <>Fixed center position spring overshoot jiggle</> },
      { tag: 'fix', text: <>Fixed action success morph-back and hover re-expand</> },
      { tag: 'fix', text: <>Fixed hover spring loop and center morph collapse</> },
      { tag: 'new', text: <>Vercel Web Analytics integration</> },
    ],
  },
  {
    version: 'v0.1.5',
    date: 'Feb 15, 2026',
    title: 'Squish Animations & Builder',
    items: [
      { tag: 'new', text: <>New <code>squishDelay</code> timing prop for more satisfying liquid feel</> },
      { tag: 'new', text: <>Improved bounce animations for a gooeier effect</> },
      { tag: 'new', text: <>Simplified interactive builder in demo</> },
    ],
  },
  {
    version: 'v0.1.3',
    date: 'Feb 14, 2026',
    title: 'Spring Animations & Registry',
    items: [
      { tag: 'new', text: <>Spring option to enable/disable bounce animations</> },
      { tag: 'new', text: <>shadcn/ui registry support</> },
      { tag: 'fix', text: <>Fixed CSS modules not working in npm build</> },
      { tag: 'fix', text: <>Fixed DTS build with <code>@types/node</code></> },
    ],
  },
  {
    version: 'v0.1.1',
    date: 'Feb 14, 2026',
    title: 'Squish Effects & Polish',
    items: [
      { tag: 'new', text: <>Gooey squish effects: landing bounce, expand/collapse blob squish</> },
      { tag: 'new', text: <>Elastic spring on header squish during expand/collapse</> },
      { tag: 'new', text: <>Dynamic springs, pill resize squish, error shake</> },
      { tag: 'fix', text: <>Skip pill resize squish when toast is about to expand (promise resolve/reject)</> },
      { tag: 'new', text: <>Demo site with Vercel deployment and OG image</> },
    ],
  },
  {
    version: 'v0.1.0',
    date: 'Feb 14, 2026',
    title: 'Initial Release',
    items: [
      { tag: 'new', text: <>Organic blob morph animation (pill to blob and back)</> },
      { tag: 'new', text: <>Five toast types: default, success, error, warning, info</> },
      { tag: 'new', text: <>Description body with string or ReactNode support</> },
      { tag: 'new', text: <>Action button with optional success label morph-back</> },
      { tag: 'new', text: <>Promise toasts with loading to success/error transitions</> },
      { tag: 'new', text: <>Configurable display duration and animation timings</> },
      { tag: 'new', text: <>Custom fill color, border color, and border width</> },
      { tag: 'new', text: <>CSS class overrides via <code>classNames</code> prop</> },
      { tag: 'new', text: <>Built on Sonner and Motion</> },
    ],
  },
]

type Filter = 'all' | Tag
const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'new', label: 'Features' },
  { id: 'fix', label: 'Fixes' },
  { id: 'breaking', label: 'Breaking' },
]
const TAG_LABEL: Record<Tag, string> = { new: 'NEW', fix: 'FIX', breaking: 'BREAKING' }
const OLDER_PREVIEW = 4

function Items({ items }: { items: Item[] }) {
  return (
    <ul className="cl-items">
      {items.map((it, i) => (
        <li key={i} className="cl-item">
          <span className={`cl-tag cl-tag--${it.tag}`}>{TAG_LABEL[it.tag]}</span>
          <span className="cl-text">{it.text}</span>
          {it.visual}
        </li>
      ))}
    </ul>
  )
}

export function Changelog() {
  const [filter, setFilter] = useState<Filter>('all')
  const [open, setOpen] = useState<Record<string, boolean>>({})
  const [showAll, setShowAll] = useState(false)

  const filtered = RELEASES.map((r) => ({ ...r, items: filter === 'all' ? r.items : r.items.filter((i) => i.tag === filter) })).filter((r) => r.items.length)
  const latest = filtered.filter((r) => r.version === 'v1.1.1' || r.version === 'v1.1.0' || r.version === 'v1.0.0')
  const older = filtered.filter((r) => r.version !== 'v1.1.1' && r.version !== 'v1.1.0' && r.version !== 'v1.0.0')
  const shownOlder = showAll ? older : older.slice(0, OLDER_PREVIEW)
  const hiddenCount = older.length - shownOlder.length

  return (
    <main id="main" className="changelog">
      <div className="cl-head">
        <div>
          <h1 className="cl-title">Changelog</h1>
          <p className="cl-sub">Every release, newest first.</p>
        </div>
        <div className="cl-filters" role="radiogroup" aria-label="Filter changes">
          {FILTERS.map((f) => (
            <button key={f.id} type="button" role="radio" aria-checked={filter === f.id} className="cl-filter" data-active={filter === f.id} onClick={() => setFilter(f.id)}>
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {latest.map((r) => (
        <article key={r.version} className="cl-release" aria-labelledby={`cl-${r.version}`}>
          <div className="cl-meta">
            <span className="cl-version">{r.version}</span>
            <span className="cl-date">{r.date}</span>
            {r.version === 'v1.1.1' && <span className="cl-latest">Latest</span>}
          </div>
          <div className={`cl-main${r.version === 'v1.1.1' ? ' cl-main--latest' : ''}`}>
            <h2 id={`cl-${r.version}`} className={r.version === 'v1.1.1' ? 'cl-h2' : 'cl-h2 cl-h2--sm'}>{r.title}</h2>
            <Items items={r.items} />
          </div>
        </article>
      ))}

      {older.length > 0 && (
        <div className="cl-older">
          {shownOlder.map((r) => {
            const isOpen = !!open[r.version]
            return (
              <div key={r.version} className="cl-row" data-open={isOpen}>
                <button type="button" className="cl-row-head" aria-expanded={isOpen} aria-controls={`cl-body-${r.version}`} onClick={() => setOpen((o) => ({ ...o, [r.version]: !o[r.version] }))}>
                  <span className="cl-row-version">{r.version}</span>
                  <span className="cl-row-date">{r.date}</span>
                  <span className="cl-row-title">{r.title}</span>
                  <span className="cl-row-icon" aria-hidden="true">{isOpen ? '−' : '+'}</span>
                </button>
                {isOpen && (
                  <div id={`cl-body-${r.version}`} className="cl-row-body">
                    <Items items={r.items} />
                  </div>
                )}
              </div>
            )
          })}
          {(hiddenCount > 0 || showAll) && older.length > OLDER_PREVIEW && (
            <button type="button" className="cl-more" onClick={() => setShowAll((v) => !v)}>
              {showAll ? 'Show fewer releases' : `Show ${hiddenCount} older release${hiddenCount === 1 ? '' : 's'}`}
            </button>
          )}
        </div>
      )}
      {!filtered.length && <p className="cl-empty">No changes match this filter.</p>}
    </main>
  )
}

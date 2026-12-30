# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.1.1] - 2026-12-30

### Fixed

- Right-side toasts (and their RTL counterparts) no longer flash mirrored text while they animate out ([#28](https://github.com/anl331/goey-toast/pull/28), thanks @killian-dv)

## [1.1.0] - 2026-12-20

### Changed

- **Visual change:** default colors are now neutral, so toasts don't clash with the host app's theme. Light: white fill (`#ffffff`), `#0A0A0A` titles, `#404040` descriptions, `#737373` timestamps and default dot. Dark: pure black fill (`#000000`), `#FAFAFA` titles, `#D4D4D4` descriptions, `#A3A3A3` default dot. Shadows and ink alphas use pure black instead of warm brown. Semantic colors (success, error, warning, info) and button colors are unchanged. To keep the 1.0 warm look, set the public `--gooey-*` variables (for example `--gooey-fill: #17150F` and `--gooey-title-text: #F5F3EE` in dark)
- Tighter shadow: it sits only under the toast, never at the sides or above, and every layer drops further than it blurs. The hairline outline ring is gone. Light: `drop-shadow(0 1px 0.5px rgba(0,0,0,0.05)) drop-shadow(0 4px 3px rgba(0,0,0,0.06))`; dark: the same at 30%. `elevated` uses a slightly deeper version
- The `elevated` sheen fades to neutral `#E5E5E5` instead of cream, and the dark sheen is subtler so black stays black
- The warning glyph's ink is `#0A0A0A`

## [1.0.0] - 2026-12-18

### Added

- Notification presets, each a `gooeyToast` method that returns the toast id: `message` (avatar, 2-line preview, Reply / Mark read), `call` (avatar stack with "+N", live m:ss timer, Join / Decline), `share` (file chip with Open), `connection` (offline pill with an optional "retry in Ns" countdown in its `titleMeta`, updated without re-announcing; `connection.online(id, { synced })` flips it to "Back online"), `appUpdate` (release notes, an optional `detail` footer line such as "18 MB · takes about a minute", Restart now / Later; called `appUpdate` because `update` already exists), `permission` (two equal buttons), `payment` (big amount with muted cents, dashed receipt row), `achievement` (gold badge, 7 day dots with today ringed, a one-shot confetti burst from the card's shoulder) and `steps` (n/m count, 6px bar, struck-through done steps, "start →" on the current one). Buttons close the toast after their callback. `call` and `permission` stay open until acted on; `message`, `share` and `appUpdate` stay 8s; the rest use the normal timer. `message`, `call`, `share`, `appUpdate` and `steps` show no countdown bar. Override with `duration` (ms, or `Infinity`). Option types (`GooeyMessageOptions`, ...) are exported
- `titleMeta` option: a small label right after the title in the header (e.g. `"v2.4"`), in the toast's type colour (override with `--gooey-title-meta`) and 10px from the title, part of the pill; it never shrinks, a long title ellipsizes first. Settable via `gooeyToast.update(id, { titleMeta })` and included in the screen reader announcement. `appUpdate` uses it for the version
- `achievement` confetti shoots up from behind the card's top edge in the shoulder beside the title (mirrored for right-side toasts) as the card opens, then rains down in front of the card. No badge needed. It plays once and not under reduced motion. `confetti` option: `true` (default palette, themeable via `--gooey-confetti-1`..`5`), one colour string, an array of colours to cycle, or `false` for none

### Changed

- **BREAKING:** Replaced `framer-motion` peer dependency with [`motion`](https://motion.dev) (`>=11.11.12`, the first release that ships `motion/react`). Host apps must uninstall `framer-motion`, install `motion`, and use `motion/react` imports if they reference Motion directly. goey-toast internals now import from `motion/react`.
- **New look.** Titles are 14px ink text; the type color moves to a solid 20px icon dot with a white glyph. Retuned semantic palette (`#1F9D55` / `#D9342B` / `#B7791F` / `#2563EB`), warm licorice dark theme (`#17150F`), 14px descriptions, 12px tabular timestamps
- **Visual change for theming:** `--gooey-title-{type}` now colors the icon dot; the title text uses the new `--gooey-title-text`. If you set `--gooey-title-default` as your text color, rename it to `--gooey-title-text`
- Action buttons are solid fills with white text (each at least 4.5:1 contrast, light and dark) instead of tinted pills
- Hairline edge and layered shadow as drop-shadow filters on the blob, so they follow the goo shape while it morphs
- Progress bar: 4px, rounded, fades from the type color to a lighter tint
- Even 16px padding inside the expanded body (it was 10px at the sides)
- Collapsed stack is a "candy deck": toasts behind the front one show only their shape, tinted one step deeper per layer, back layers take the front toast's width so the deck narrows evenly toward the back, and the front toast shows a "+N" count of the toasts behind it; hovering the stack brings their content back
- New `elevated` prop on `GooeyToaster`, on by default: a soft white-to-cream sheen, deeper layered shadow, beveled icon dot and raised buttons. Pass `elevated={false}` for the flat look
- Default toasts get a neutral gray dot with a solid white bell (`--gooey-title-default`), so they read as "no type" next to the colored ones
- Long titles truncate with "…" instead of stretching the pill: the title row is capped at `min(300px, 100vw - 96px)`; `titleMeta` stays visible
- The open card is always at least 64px wider than the pill, so a long title still leaves room for the goo neck
- The close is a spring with the same squash-and-rebound as the open, anchored at the edge the toast lands on (bottom positions squash into the bottom edge); the title and icon bounce with it
- Warning toasts use a brighter yellow dot with a small ink triangle and "!" inside, so the glyph keeps its contrast
- Liquid upload progress: `gooeyToast.update(id, { progress })` (0–1) on a promise toast fills the pill with liquid and shows a percentage
- The deck peeks upward at every position (top positions used to peek down), with small 6px layers at the top so it never jams against the screen edge
- Exit: toasts dip slightly toward the screen, then leave; `gooeyToast.dismiss()` lets the cards leave one by one (70ms apart, newest first; instant with reduced motion)

### Fixed

- Dark-mode action buttons failed contrast (for example `#42A5F5` on `#0D47A1`, about 3.3:1)
- Hovering an expanded stack could overlap cards: toasts behind the front one were measured while scaled down in the deck. Heights now ignore transforms, so cards sit an even 14px apart
- Collapsed pills with a text icon (avatar initials, a "$") sat up to 4px below center; the icon and title are now centered in every pill
- When a card turned back into a pill, its timestamp briefly showed outside the pill; it now fades in once the pill has room
- The title could stay slightly shrunk after a card turned back into a pill without closing
- Bottom-position toasts jumped when they closed; they now shrink with the blob
- `displayDuration: Infinity` closed the toast immediately; it now stays open
- The "+N" deck count could sit outside the pill next to a timestamp

- Screen readers announced each toast more than once: the toast element and Sonner's `<section>` were both live regions on top of the `GooeyToaster` announcer. The toast no longer sets `role` / `aria-live`, and `GooeyToaster` sets Sonner's section to `aria-live="off"`; the announcer is the single source
- Close button: always visible on touch screens (it only appeared on hover), a 28px hit area around the 20px button, and a visible `:focus-visible` outline in place of a faint shadow

## [0.6.0] - 2026-11-09

### Added

- `GooeyToaster` `theme="system"`: follows `prefers-color-scheme` and updates live (fixes [#22](https://github.com/anl331/goey-toast/issues/22))
- Public CSS variables for theming (`--gooey-fill`, `--gooey-border`, `--gooey-border-width`, `--gooey-title-*`, `--gooey-description`, `--gooey-timestamp`, `--gooey-action-*`, `--gooey-progress-*`, `--gooey-close-fg`). Declare them anywhere in the tree (`:root`, `.dark`, ...) to override the built-in colors; works with Tailwind / shadcn tokens
- `forced-colors: active` styles for Windows High Contrast
- shadcn registry wrapper maps the variables to shadcn tokens, follows the `.dark` class, and defaults to `theme="system"`
- Notification sounds: `GooeyToaster` `sound` (default `true`) and `soundVolume` (0-1, default `0.4`) props, plus a per-toast `sound` option on `GooeyToastOptions` and `GooeyPromiseData` that overrides the global setting. Tones are synthesized with the Web Audio API (no audio files, no dependencies), one per toast type. Promise toasts play the resolved state's sound; `gooeyToast.update` plays the new type's sound when the type changes. Plays are throttled (80ms) and skipped while the tab is hidden.
- Custom sound files: `sound` (global prop and per-toast option) now also accepts a URL string or a per-type map such as `{ success: '/ding.mp3' }`. Files are fetched, decoded and cached once per URL; types missing from a map, and files that fail to load, fall back to the built-in tone. New `preloadGooeySounds(urls)` export and `GooeySoundOption` type. A map may include a `default` key used for any type not listed. Set a full map once on the root `GooeyToaster` and every toast uses it: the files are fetched on mount (no AudioContext is created until a toast plays, and the first toast waits for an in-flight fetch rather than falling back to the built-in tone).

### Changed

- **Sound and the progress bar are now on by default.** Toasts play a short built-in tone per type and show a countdown bar (on toasts with a description or action). Opt out with `<GooeyToaster sound={false} showProgress={false} />`, or per toast with `{ sound: false, showProgress: false }`
- Theme is now a subscribable store: already-mounted toasts restyle when the theme changes (previously only toasts created afterwards could pick it up, and the first toast could render before the theme was set)
- The blob fill/stroke moved from SVG attributes into CSS; `fillColor` / `borderColor` / `borderWidth` now set `--gooey-fill` / `--gooey-border` / `--gooey-border-width` on the toast wrapper (same behavior)
- Corrected the shadcn registry docs (center positions, theme values, missing props)
- Container-hover detection now observes only Sonner's toaster section instead of all of `document.body`, so DOM changes elsewhere in the app no longer trigger lookups
- CI: GitHub Actions runs typecheck, tests and build on Node 20 and 22, plus a CLI smoke test on Node 18
- Dev dependency security updates (`npm audit fix`); no runtime dependency was affected
- Agent Skill (`SKILL.md`) documents theming/dark mode, CSS variables, sounds and the progress bar so coding agents set them up correctly
- Demo site: new docs sections for Theming & Dark Mode, CSS Variables, Notification Sounds and Progress Bar

### Fixed

- Toasts stayed light when the app switched to dark mode, including with `theme={resolvedTheme}` from next-themes ([#22](https://github.com/anl331/goey-toast/issues/22))
- Progress bar now starts when the toast expands and runs exactly as long as the toast stays open (it used to start while the toast was still a pill, with the wrong duration on first render)

- `GooeyToaster` `showTimestamp={false}` now correctly hides timestamps on all toasts globally (fixes [#20](https://github.com/anl331/goey-toast/issues/20))
- Promise toasts respect the global `showTimestamp` setting when no per-toast override is provided

## [0.5.0] - 2026-06-08

### Added

- Bundled Agent Skill (`skills/goey-toast/SKILL.md`) so coding agents (Claude Code, Cursor, etc.) can install and use goey-toast correctly — install via `npx skills add anl331/goey-toast` ([skills.sh](https://www.skills.sh/))
- `goey-toast` CLI (`npx goey-toast add-skill`) to copy the skill into a project, with `--agents` (write/append `AGENTS.md` pointer) and `--dir` (custom target) flags, plus `print-skill`
- "AI Agents & Skills" section added to the docs site and README

## [0.4.1] - 2026-06-08

### Added

- Global `showTimestamp` configuration on `GooeyToaster` to enable/disable timestamps for all toasts by default
- Per-toast `showTimestamp` override still available to prioritize specific notifications

### Fixed

- Stack hover transitions no longer snap/flash — stack offset corrections now apply synchronously before paint, allowing smooth eased motion between stacked positions
- Expanded stack transitions honor `prefers-reduced-motion` (collapse to near-instant)
- Toast title descenders (`g`, `y`, `p`, `q`) no longer clipped at the bottom

## [0.4.0] - 2026-03-29

### Added

- Close button with configurable position (`top-left` / `top-right`) via `closeButton` prop on `GooeyToaster`
- Close button inherits toast border/fill styling; uses shadow when no border is set
- Close button visible on hover, touch, and keyboard focus with scale animation
- Dark mode support for close button with light glow shadow
- Optional `showTimestamp` prop to show/hide timestamp on individual toasts (default `true`)
- Backward-compatible export aliases for v0.2.x users (`GoeyToaster`, `goeyToast`, etc.)

### Fixed

- ESM export broken in v0.3.0 — rebuilt exports to reference correct renamed variables
- Center toast positioning on mobile viewports (≤600px)
- Toast header stretching full width due to `display: flex` regression — restored `inline-flex`
- Swipe-to-dismiss now works for compact (no-description) toasts — `toastId` always passed
- Close button position correctly mirrors for right-side and center toast positions

## [0.1.0] - 2026-02

### Added

- Organic blob morph animation (pill to blob and back)
- Five toast types: default, success, error, warning, info
- Description body with string or ReactNode support
- Timestamp display on toast UI with optional `showTimestamp` toggle

- Action button with optional success label morph-back
- Promise toasts with loading to success/error transitions
- Configurable timing: expand delay, morph duration, collapse, display
- Position support: top-left, top-right, bottom-left, bottom-right
- Right-side positions auto-mirror the blob horizontally
- Pre-dismiss collapse animation (blob shrinks to pill before exit)
- Custom fill color, border color, and border width
- CSS class overrides via classNames prop
- Built on Sonner and Framer Motion

# gooey-toast

[![gooey-toast](https://goey-toast.vercel.app/og-image.png)](https://goey-toast.vercel.app)

**[Live Demo & Docs](https://goey-toast.vercel.app)**

## Features

- Organic blob morph animation (pill &rarr; blob &rarr; pill)
- Five toast types: default, success, error, warning, info
- Promise toasts with loading &rarr; success/error transitions
- Action buttons with optional success label morph-back
- Description body supporting strings and React components
- Configurable display duration and bounce intensity
- Custom fill color, border color, and border width
- CSS class overrides via `classNames` prop
- 6 positions with automatic horizontal mirroring for right-side positions
- Center positions with symmetric morph animation
- Hover pause: hovering an expanded toast pauses the dismiss timer
- Hover re-expand: hovering a collapsed pill re-expands the toast
- Pre-dismiss collapse animation
- In-place toast updates via `gooeyToast.update()`
- Dismiss by type filter: `gooeyToast.dismiss({ type: 'error' })`
- Light, dark and `system` themes that update live, plus RTL layout support
- Themeable with CSS variables (`--gooey-*`) — works with Tailwind and shadcn/ui tokens
- Notification sounds (on by default): built-in tones per type or your own audio files
- Windows High Contrast (`forced-colors`) support
- Animation presets: smooth, bouncy, subtle, snappy
- Timestamp display on expanded toasts with optional `showTimestamp` toggle
- Close button with configurable position (`top-left` / `top-right`)
- Countdown progress bar (on by default) with hover-pause and re-expand
- Keyboard dismiss (Escape) and swipe-to-dismiss on mobile
- Toast queue with configurable overflow strategy
- Dismiss callbacks: `onDismiss` and `onAutoClose`

## Installation

```bash
npm install goey-toast
```

### shadcn/ui

```bash
npx shadcn@latest add https://goey-toast.vercel.app/r/goey-toaster.json
```

This installs a thin wrapper component at `components/ui/goey-toaster.tsx` and auto-installs the `goey-toast` and `motion` packages. The wrapper maps the `--gooey-*` CSS variables to your shadcn tokens, follows the `.dark` class automatically, and defaults to `theme="system"`. Edit the `GOOEY_SHADCN_CSS` block in the installed file to change the mapping; on older shadcn setups whose tokens are bare HSL triplets, wrap each one with `hsl()` (for example `hsl(var(--popover))`).

### AI Agents (Skill)

goey-toast ships a bundled [Agent Skill](https://www.skills.sh/) (`SKILL.md`) so coding agents (Claude Code, Cursor, etc.) know how to install and use it correctly — the required `<GooeyToaster />` mount, the `styles.css` import, and the full API.

Install from the skills.sh registry:

```bash
npx skills add anl331/goey-toast
```

Or copy the skill into your project from the package itself:

```bash
npx goey-toast add-skill            # -> .claude/skills/goey-toast/SKILL.md
npx goey-toast add-skill --agents   # also append an AGENTS.md pointer
npx goey-toast add-skill --dir .cursor/skills/goey-toast
```

### Peer Dependencies

goey-toast requires the following peer dependencies:

```bash
npm install react react-dom motion
```

| Package        | Version    |
| -------------- | ---------- |
| react          | >= 18.0.0  |
| react-dom      | >= 18.0.0  |
| motion         | >= 11.11.12 |

### CSS Import (Required)

You **must** import the goey-toast stylesheet for the component to render correctly:

```tsx
import 'goey-toast/styles.css'
```

Add this import once in your app's entry point (e.g., `main.tsx` or `App.tsx`). Without it, toasts will appear unstyled.

## Quick Start

```tsx
import { GooeyToaster, gooeyToast } from 'goey-toast'
import 'goey-toast/styles.css'

function App() {
  return (
    <>
      <GooeyToaster position="bottom-right" />
      <button onClick={() => gooeyToast.success('Saved!')}>
        Save
      </button>
    </>
  )
}
```

## API Reference

### `gooeyToast` Methods

```ts
gooeyToast(title, options?)              // default (neutral)
gooeyToast.success(title, options?)      // green
gooeyToast.error(title, options?)        // red
gooeyToast.warning(title, options?)      // yellow
gooeyToast.info(title, options?)         // blue
gooeyToast.promise(promise, data)        // loading -> success/error
gooeyToast.update(id, options)           // update an existing toast in-place
gooeyToast.dismiss(idOrFilter?)          // dismiss one, by type, or all toasts
```

#### `gooeyToast.update(id, options)`

Updates an existing toast in-place without removing and re-creating it.

```tsx
const id = gooeyToast('Uploading...', {
  icon: <SpinnerIcon />,
})

// Later, update the toast
gooeyToast.update(id, {
  title: 'Upload complete',
  type: 'success',
  description: '3 files uploaded.',
  icon: null, // clears the custom icon
})
```

**`GooeyToastUpdateOptions`:**

| Option        | Type              | Description                   |
| ------------- | ----------------- | ----------------------------- |
| `title`       | `string`          | New title text                |
| `description` | `ReactNode`       | New body content              |
| `type`        | `GooeyToastType`   | Change the toast type/color   |
| `action`      | `GooeyToastAction` | New action button             |
| `icon`        | `ReactNode \| null` | Custom icon (pass `null` to clear) |

#### `gooeyToast.dismiss(idOrFilter?)`

Dismiss a single toast by ID, all toasts of a given type, or all toasts at once.

```ts
// Dismiss a specific toast
gooeyToast.dismiss(toastId)

// Dismiss all error toasts
gooeyToast.dismiss({ type: 'error' })

// Dismiss multiple types
gooeyToast.dismiss({ type: ['error', 'warning'] })

// Dismiss all toasts
gooeyToast.dismiss()
```

### `GooeyToastOptions`

Options passed as the second argument to `gooeyToast()` and type-specific methods.

| Option        | Type                 | Description                        |
| ------------- | -------------------- | ---------------------------------- |
| `description` | `ReactNode`          | Body content (string or component) |
| `action`      | `GooeyToastAction`    | Action button configuration        |
| `icon`        | `ReactNode`          | Custom icon override               |
| `duration`    | `number`             | Display duration in ms             |
| `id`          | `string \| number`   | Unique toast identifier            |
| `classNames`  | `GooeyToastClassNames`| CSS class overrides                |
| `fillColor`   | `string`             | Background color of the blob       |
| `borderColor` | `string`             | Border color of the blob           |
| `borderWidth` | `number`             | Border width in px (default 1.5)   |
| `timing`      | `GooeyToastTimings`   | Animation timing overrides         |
| `spring`      | `boolean`            | Enable spring/bounce animations (default `true`) |
| `bounce`      | `number`             | Spring intensity from `0.05` (subtle) to `0.8` (dramatic), default `0.4` |
| `showTimestamp` | `boolean`         | Show/hide timestamp in toast header/body (default `true`) |
| `titleMeta`   | `string`             | Small label right after the title, e.g. `"v2.4"`, in the type colour (`--gooey-title-meta` overrides); long titles ellipsize first. Settable via `update()` |
| `showProgress`| `boolean`            | Show countdown progress bar (default: global setting, `true`) |
| `sound`       | `boolean \| string \| Record` | Override the global `sound` setting for this toast |
| `onDismiss`   | `(id) => void`       | Called when toast is dismissed (any reason)       |
| `onAutoClose` | `(id) => void`       | Called only on timer-based auto-dismiss           |
| `preset`      | `AnimationPresetName`| Animation preset (`'smooth'`, `'bouncy'`, `'subtle'`, `'snappy'`) |

### `GooeyToastAction`

| Property       | Type       | Required | Description                                  |
| -------------- | ---------- | -------- | -------------------------------------------- |
| `label`        | `string`   | Yes      | Button text                                  |
| `onClick`      | `() => void` | Yes   | Click handler                                |
| `successLabel` | `string`   | No       | Label shown after click (morphs back to pill)|

### `GooeyToastTimings`

Fine-tune animation speeds per toast.

| Property           | Type     | Default | Description                          |
| ------------------ | -------- | ------- | ------------------------------------ |
| `displayDuration`  | `number` | 4000    | Milliseconds toast stays expanded    |

### `GooeyToastClassNames`

Override styles for any part of the toast.

| Key             | Target           |
| --------------- | ---------------- |
| `wrapper`       | Outer container  |
| `content`       | Content area     |
| `header`        | Icon + title row |
| `title`         | Title text       |
| `icon`          | Icon wrapper     |
| `description`   | Body text        |
| `actionWrapper` | Button container |
| `actionButton`  | Action button    |

### `GooeyToasterProps`

Props for the `<GooeyToaster />` component.

| Prop         | Type                                  | Default          | Description                                   |
| ------------ | ------------------------------------- | ---------------- | --------------------------------------------- |
| `position`   | `'top-left' \| 'top-center' \| 'top-right' \| 'bottom-left' \| 'bottom-center' \| 'bottom-right'` | `'bottom-right'` | Toast position |
| `duration`   | `number`                              | --               | Default display duration in ms                |
| `gap`        | `number`                              | `14`             | Gap between stacked toasts (px)               |
| `offset`     | `number \| string`                    | `'24px'`         | Distance from screen edge                     |
| `theme`      | `'light' \| 'dark' \| 'system'`    | `'light'`        | Color theme; `'system'` follows the OS and updates live |
| `toastOptions` | `Partial<ExternalToast>`            | --               | Default options passed to Sonner              |
| `spring`     | `boolean`                             | `true`           | Enable spring/bounce animations globally      |
| `bounce`     | `number`                              | `0.4`            | Spring intensity: `0.05` (subtle) to `0.8` (dramatic) |
| `preset`     | `AnimationPresetName`                 | --               | Animation preset for all toasts               |
| `closeOnEscape` | `boolean`                          | `true`           | Dismiss most recent toast on Escape key       |
| `closeButton`  | `boolean \| 'top-left' \| 'top-right'` | `false`       | Show close button on hover                    |
| `elevated`     | `boolean`                             | `true`        | Elevated finish (default): soft sheen, deeper shadow, beveled icon dot, raised buttons. `false` for the flat look |
| `showProgress` | `boolean`                           | `true`           | Show countdown progress bar on all toasts     |
| `maxQueue`   | `number`                              | `Infinity`       | Maximum queued toasts                         |
| `queueOverflow` | `'drop-oldest' \| 'drop-newest'`   | `'drop-oldest'`  | Queue overflow strategy                       |
| `dir`        | `'ltr' \| 'rtl'`                     | `'ltr'`          | Layout direction                              |
| `swipeToDismiss` | `boolean`                         | `true`           | Enable swipe-to-dismiss on mobile             |
| `showTimestamp` | `boolean`                         | `true`           | Show/hide timestamp on all toasts globally     |
| `sound`      | `boolean \| string \| Record`        | `true`           | `true` = built-in tone, string = audio file URL, object = per-type URLs |
| `soundVolume` | `number`                            | `0.4`            | Sound volume, `0` to `1`                      |

### `GooeyPromiseData<T>`

Configuration for `gooeyToast.promise()`.

| Property      | Type                                          | Required | Description                                    |
| ------------- | --------------------------------------------- | -------- | ---------------------------------------------- |
| `loading`     | `string`                                      | Yes      | Title shown during loading                     |
| `success`     | `string \| ((data: T) => string)`             | Yes      | Title on success (static or derived from result)|
| `error`       | `string \| ((error: unknown) => string)`      | Yes      | Title on error (static or derived from error)  |
| `description` | `object`                                      | No       | Per-phase descriptions (see below)             |
| `action`      | `object`                                      | No       | Per-phase action buttons (see below)           |
| `classNames`  | `GooeyToastClassNames`                         | No       | CSS class overrides                            |
| `fillColor`   | `string`                                      | No       | Background color of the blob                   |
| `borderColor` | `string`                                      | No       | Border color of the blob                       |
| `borderWidth` | `number`                                      | No       | Border width in px                             |
| `timing`      | `GooeyToastTimings`                            | No       | Animation timing overrides                     |
| `spring`      | `boolean`                                     | No       | Enable spring/bounce animations (default `true`) |
| `bounce`      | `number`                                      | No       | Spring intensity: `0.05` (subtle) to `0.8` (dramatic), default `0.4` |
| `onDismiss`   | `(id: string \| number) => void`              | No       | Called when toast is dismissed (any reason)       |
| `onAutoClose` | `(id: string \| number) => void`              | No       | Called only on timer-based auto-dismiss           |

**`description` sub-fields:**

| Key       | Type                                             |
| --------- | ------------------------------------------------ |
| `loading` | `ReactNode`                                      |
| `success` | `ReactNode \| ((data: T) => ReactNode)`          |
| `error`   | `ReactNode \| ((error: unknown) => ReactNode)`   |

**`action` sub-fields:**

| Key       | Type              |
| --------- | ----------------- |
| `success` | `GooeyToastAction` |
| `error`   | `GooeyToastAction` |

## Notification presets

Ready-made toasts for common notifications. Each returns the toast id, and each button closes the toast after running its callback. `call` and `permission` stay open until acted on; `message`, `share` and `appUpdate` stay open 8s; the rest use the normal timer. `message`, `call`, `share`, `appUpdate` and `steps` show no countdown bar. Pass `duration` (ms, or `Infinity`) to change it. Avatars take an image URL or initials.

```tsx
gooeyToast.message({ from: 'Maya Chen', text: 'Can we push the review to 3:30?', time: '2m', onReply, onMarkRead })
gooeyToast.call({ title: 'Design sync', people: [{ name: 'Ana' }, { name: 'Leo' }, { name: 'Sam' }, { name: 'Kim' }], live: startedAt, onJoin, onDecline })
gooeyToast.share({ from: 'Ana', note: 'Notes inside.', file: { name: 'Q3 report.pdf', size: '2.4 MB', meta: '12 pages' }, onOpen })
const id = gooeyToast.connection({ retryIn: 4 }) // "You're offline", titleMeta counts "retry in 4s" down quietly
gooeyToast.connection.online(id, { synced: 3 }) // later: "Back online"
gooeyToast.appUpdate({ version: '2.4', notes: ['Faster sync', 'Dark mode', '12 bug fixes'], detail: '18 MB · takes about a minute', onRestart, onLater })
gooeyToast.permission({ title: 'Turn on notifications', text: 'Get a ping when you are mentioned.', onAllow, onDeny })
gooeyToast.payment({ amount: 1240, currency: 'USD', from: 'Northwind Studio', receipt: { id: 'INV-2041', method: 'Visa ••4242', href: '/receipts/2041' } })
gooeyToast.achievement({ title: '7-day streak', text: 'You wrote every day this week.', badge: 7, days: [true, true, true, true, true, true, true], best: 12 })
gooeyToast.steps({ title: 'Set up workspace', steps: [{ label: 'Create your account', done: true }, { label: 'Invite your team' }], onStart: (i) => {} })
```

`achievement` shoots confetti up from behind the card's top edge, beside the title, as the card opens; it falls back down in front of the card (once; skipped under reduced motion; no badge needed). `confetti: '#ff0066'` makes every piece one colour, an array cycles through the colours you give it, and `confetti: false` turns it off. The default palette reads `--gooey-confetti-1` to `--gooey-confetti-5`, so a theme can override it.

`appUpdate` is not called `update` because `gooeyToast.update(id, options)` already exists; it shows the version next to the title via `titleMeta`. Option types (`GooeyMessageOptions`, `GooeyCallOptions`, ...) are exported.

## Usage Examples

### Description

```tsx
gooeyToast.error('Payment failed', {
  description: 'Your card was declined. Please try again.',
})
```

### Custom React Component as Description

```tsx
gooeyToast.success('Deployment complete', {
  description: (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div>
        <span>Environment:</span> <strong>Production</strong>
      </div>
      <div>
        <span>Branch:</span> <strong>main @ 3f8a2c1</strong>
      </div>
    </div>
  ),
})
```

### Action Button with Success Label

```tsx
gooeyToast.info('Share link ready', {
  description: 'Your link has been generated.',
  action: {
    label: 'Copy to Clipboard',
    onClick: () => navigator.clipboard.writeText(url),
    successLabel: 'Copied!',
  },
})
```

### Promise Toast

```tsx
gooeyToast.promise(saveData(), {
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
})
```

### Custom Styling

```tsx
gooeyToast.success('Styled!', {
  fillColor: '#1a1a2e',
  borderColor: '#333',
  borderWidth: 2,
  classNames: {
    wrapper: 'my-wrapper',
    title: 'my-title',
    description: 'my-desc',
    actionButton: 'my-btn',
  },
})
```

### Display Duration

```tsx
gooeyToast.success('Saved', {
  description: 'Your changes have been synced.',
  timing: { displayDuration: 5000 },
})
```

### Disabling Spring Animations

Disable bounce/spring animations for a cleaner, more subtle look:

```tsx
// Per-toast: disable spring for this toast only
gooeyToast.success('Saved', {
  description: 'Your changes have been synced.',
  spring: false,
})

// Globally: disable spring for all toasts
<GooeyToaster spring={false} />
```

When `spring` is `false`, all spring-based animations (landing squish, blob squish, morph transitions, pill resize, header squish) use smooth ease-in-out curves instead. Error shake animations still work regardless of this setting.

### Bounce Intensity

Control how dramatic the spring effect feels with a single `bounce` value:

```tsx
// Subtle, barely-there spring
gooeyToast.success('Saved', { bounce: 0.1 })

// Default feel
gooeyToast.success('Saved', { bounce: 0.4 })

// Jelly mode
gooeyToast.success('Saved', { bounce: 0.8 })

// Set globally via GooeyToaster
<GooeyToaster bounce={0.6} />
```

The `bounce` value (0.05 to 0.8) controls spring stiffness, damping, and squish magnitude together so you get a consistent feel from one number.

### Theming (light, dark, system)

```tsx
<GooeyToaster theme="dark" />    // always dark
<GooeyToaster theme="system" />  // follows prefers-color-scheme, updates live
```

Theme changes restyle toasts that are already on screen, not just new ones. With `next-themes` and similar, pass the resolved theme (`resolvedTheme`) or use `"system"`.

For full control, override the public CSS variables. The library only sets private `--_gooey-*` values and reads `var(--gooey-*, <default>)`, so your variables win when declared anywhere in the tree (`:root`, `.dark`, a parent element):

| Variable | Controls |
| -------- | -------- |
| `--gooey-fill` | Toast background (blob and close button) |
| `--gooey-border`, `--gooey-border-width` | Border color and width |
| `--gooey-title-text` | Title text |
| `--gooey-title-{default,success,error,warning,info,loading}` | Icon dot color per phase |
| `--gooey-description`, `--gooey-timestamp` | Description and timestamp text |
| `--gooey-action-{default,success,error,warning,info}-{bg,fg,bg-hover,bg-active}` | Action button colors per phase |
| `--gooey-progress-{default,success,error,warning,info}`, `--gooey-progress-track` | Progress bar and its track |
| `--gooey-close-fg` | Close button icon color |

The `fillColor`, `borderColor` and `borderWidth` toast options still work and take precedence over the variables for that toast.

Tailwind / shadcn example, mapping to your design tokens (follows the `.dark` class, no `theme` prop needed):

```css
.gooey-wrapper {
  --gooey-fill: var(--popover);
  --gooey-border: var(--border);
  --gooey-border-width: 1px;
  --gooey-title-text: var(--popover-foreground);
  --gooey-description: var(--muted-foreground);
}
```

The shadcn registry install (`npx shadcn@latest add .../goey-toaster.json`) ships with this mapping already applied.

Windows High Contrast / forced-colors mode is handled with system colors.

> Variables solve color theming. Non-color utility classes passed via `classNames` (`rounded-*`, `p-*`, ...) may still lose to the library's unlayered CSS depending on import order and Tailwind v4 layers.

### RTL Support

```tsx
<GooeyToaster dir="rtl" />
```

### Animation Presets

Four built-in presets: `smooth`, `bouncy`, `subtle`, `snappy`. Apply per-toast or globally:

```tsx
gooeyToast.success('Saved', { preset: 'bouncy' })

// Or globally
<GooeyToaster preset="smooth" />
```

### Progress Bar

A countdown progress bar is shown on toasts by default. Turn it off per toast or globally:

```tsx
gooeyToast.success('Saved', { showProgress: false })

// Or disable globally
<GooeyToaster showProgress={false} />
```

The bar starts when the toast expands, pauses on hover, and runs out as the toast collapses. It only shows for toasts with a body (a `description` or an `action`). The per-toast value overrides the global one.

### Keyboard Shortcuts

Press **Escape** to dismiss the most recent toast. Enabled by default; disable with `closeOnEscape={false}`.

### Swipe to Dismiss

On mobile, swipe toasts to dismiss them. Enabled by default; disable with `swipeToDismiss={false}`.

### Close Button

Show a close button on hover. Position it `top-left` (default) or `top-right`:

```tsx
<GooeyToaster closeButton />
<GooeyToaster closeButton="top-left" />
<GooeyToaster closeButton="top-right" />
```

The close button inherits the toast's border and fill color styling. Hidden during the loading phase of promise toasts.

### Hiding Timestamps

```tsx
// Per-toast: hide timestamp for this toast only
gooeyToast.success('Saved', { showTimestamp: false })

// Globally: hide timestamp for all toasts
<GooeyToaster showTimestamp={false} />
```

### Notification Sounds

On by default (built-in tones); pass `sound={false}` to turn them off. Tones are synthesized with the Web Audio API (no audio files or extra dependencies), one per toast type; loading toasts are silent.

#### Set it once in your root layout

Put your sounds on the root `<GooeyToaster>`; every toast in the app uses them, with no `sound` option per toast:

```tsx
<GooeyToaster
  soundVolume={0.5}
  sound={{
    success: '/sounds/success.mp3',
    error: '/sounds/error.mp3',
    warning: '/sounds/warning.mp3',
    info: '/sounds/info.mp3',
    default: '/sounds/default.mp3',
  }}
/>
```

The files are fetched as soon as the toaster mounts (no audio context is created until a toast plays), so the first toast plays its file without delay. A type missing from the map uses the `default` file, and if there is no `default` key it uses the built-in tone.

```tsx
// Globally
<GooeyToaster sound soundVolume={0.5} />

// Per toast: override the global setting
gooeyToast.error('Upload failed', { sound: false })
gooeyToast.success('Saved', { sound: true })

// Promise toasts play the sound of the resolved state
gooeyToast.promise(save(), { loading: 'Saving', success: 'Saved', error: 'Failed' })
```

#### Custom sound files

`sound` also accepts a URL string (used for every type) or a per-type map. The lookup is `map[type] ?? map.default ?? built-in tone`, and if a file fails to load or decode the built-in tone plays instead.

```tsx
// One file for every type
<GooeyToaster sound="/sounds/notify.mp3" />

// Per-type files (other types use `default`, then the built-in tone)
<GooeyToaster sound={{ success: '/sounds/ding.mp3', error: '/sounds/buzz.mp3' }} />

// Per toast
gooeyToast.success('Saved', { sound: '/sounds/ding.mp3' })

// Optional: fetch files ahead of time (the toaster already does this for its own `sound` prop)
import { preloadGooeySounds } from 'goey-toast'
preloadGooeySounds(['/sounds/ding.mp3', '/sounds/buzz.mp3'])
```

Files are fetched once, decoded on first play with the Web Audio API, cached per URL, and played at `soundVolume`. They must be same-origin or served with CORS headers.

Browsers block audio until the user has interacted with the page; until then sounds are skipped silently. Plays are throttled to one per 80ms and skipped while the tab is hidden.

## Exports

```ts
// Components
export { GooeyToaster } from 'goey-toast'

// Toast function
export { gooeyToast } from 'goey-toast'

// Animation presets
export { animationPresets } from 'goey-toast'

// Sounds: fetch custom sound files ahead of time
export { preloadGooeySounds } from 'goey-toast'

// Types
export type {
  GooeyToastOptions,
  GooeyPromiseData,
  GooeyToasterProps,
  GooeyToastAction,
  GooeyToastClassNames,
  GooeyToastTimings,
  GooeyToastUpdateOptions,
  GooeySoundOption,
  DismissFilter,
  AnimationPreset,
  AnimationPresetName,
} from 'goey-toast'
```

## Browser Support

goey-toast works in all modern browsers that support:

- CSS custom properties
- SVG path animations
- ResizeObserver
- `motion` (Chrome, Firefox, Safari, Edge)
- Web Audio API for sounds (optional; toasts stay silent where it is unavailable)

## See Also

- **[gooey-search-tabs](https://github.com/anl331/gooey-search-tabs)** — A morphing search bar with animated tab navigation for React. [Live Demo](https://gooey-search-tabs.vercel.app)

## License

[MIT](./LICENSE)

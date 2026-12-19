import type { ReactNode } from 'react'
import type { ExternalToast, ToasterProps } from 'sonner'
import type { AnimationPresetName } from './presets'

export type GooeyToastType = 'default' | 'success' | 'error' | 'warning' | 'info'

/** `true` = built-in tone, `false` = silent, string = audio file URL for every type, map = per-type URLs (missing types use the built-in tone). */
export type GooeySoundOption = boolean | string | Partial<Record<GooeyToastType, string>>

export interface GooeyToastTimings {
  displayDuration?: number
}

export interface GooeyToastClassNames {
  wrapper?: string
  content?: string
  header?: string
  title?: string
  icon?: string
  description?: string
  actionWrapper?: string
  actionButton?: string
}

export interface GooeyToastAction {
  label: string
  onClick: () => void
  successLabel?: string
}

export interface GooeyToastData {
  title: string
  description?: ReactNode
  type: GooeyToastType
  action?: GooeyToastAction
  icon?: ReactNode
  duration?: number
  classNames?: GooeyToastClassNames
  fillColor?: string
  borderColor?: string
  borderWidth?: number
  preset?: AnimationPresetName
  spring?: boolean
  bounce?: number
  showTimestamp?: boolean
  titleMeta?: string
}

export interface GooeyToastOptions {
  description?: ReactNode
  action?: GooeyToastAction
  icon?: ReactNode
  duration?: number
  id?: string | number
  classNames?: GooeyToastClassNames
  fillColor?: string
  borderColor?: string
  borderWidth?: number
  timing?: GooeyToastTimings
  preset?: AnimationPresetName
  spring?: boolean
  bounce?: number
  showProgress?: boolean
  showTimestamp?: boolean
  /** Small muted label right after the title in the header, e.g. "v2.4". */
  titleMeta?: string
  onDismiss?: (id: string | number) => void
  onAutoClose?: (id: string | number) => void
  /** Override the global `sound` setting for this toast. */
  sound?: GooeySoundOption
}

export interface GooeyPromiseData<T> {
  loading: string
  success: string | ((data: T) => string)
  error: string | ((error: unknown) => string)
  description?: {
    loading?: ReactNode
    success?: ReactNode | ((data: T) => ReactNode)
    error?: ReactNode | ((error: unknown) => ReactNode)
  }
  action?: {
    success?: GooeyToastAction
    error?: GooeyToastAction
  }
  classNames?: GooeyToastClassNames
  fillColor?: string
  borderColor?: string
  borderWidth?: number
  timing?: GooeyToastTimings
  preset?: AnimationPresetName
  spring?: boolean
  bounce?: number
  showTimestamp?: boolean
  titleMeta?: string
  onDismiss?: (id: string | number) => void
  onAutoClose?: (id: string | number) => void
  /** Override the global `sound` setting for this toast. */
  sound?: GooeySoundOption
}

export type GooeyToastPhase = 'loading' | 'default' | 'success' | 'error' | 'warning' | 'info'

export interface GooeyToastUpdateOptions {
  title?: string
  description?: ReactNode
  type?: GooeyToastType
  action?: GooeyToastAction
  icon?: ReactNode | null
  showTimestamp?: boolean
  titleMeta?: string
  /** Task progress from 0 to 1. On a loading (promise) toast it fills the pill like liquid. */
  progress?: number
}

export interface DismissFilter {
  type: GooeyToastType | GooeyToastType[]
}

export interface GooeyToasterProps {
  position?: ToasterProps['position']
  duration?: number
  gap?: number
  offset?: number | string
  theme?: 'light' | 'dark' | 'system'
  toastOptions?: Partial<ExternalToast>
  expand?: boolean
  closeButton?: boolean | 'top-left' | 'top-right'
  richColors?: boolean
  visibleToasts?: number
  dir?: 'ltr' | 'rtl'
  preset?: AnimationPresetName
  spring?: boolean
  bounce?: number
  swipeToDismiss?: boolean
  closeOnEscape?: boolean
  maxQueue?: number
  queueOverflow?: 'drop-oldest' | 'drop-newest'
  showProgress?: boolean
  showTimestamp?: boolean
  /** Play a short synthesized tone per toast type (default false). */
  sound?: GooeySoundOption
  /** Sound volume from 0 to 1 (default 0.4). */
  soundVolume?: number
  /** "Elevated" finish: soft top-to-bottom sheen, deeper shadow, beveled icon dot and raised buttons (default true; pass `elevated={false}` for the flat look). */
  elevated?: boolean
}

// ---------------------------------------------------------------------------
// Notification presets (gooeyToast.message / call / share / ...)
// ---------------------------------------------------------------------------

/** Options every preset accepts. `duration` is how long the body stays open in ms (`Infinity` keeps it open until dismissed). */
export type GooeyPresetBaseOptions = Pick<GooeyToastOptions, 'id' | 'onDismiss' | 'onAutoClose' | 'sound' | 'classNames' | 'preset' | 'spring' | 'bounce'> & {
  duration?: number
}

export interface GooeyPresetPerson {
  name: string
  /** Image URL, or initials. Defaults to initials from `name`. */
  avatar?: string
}

export interface GooeyMessageOptions extends GooeyPresetBaseOptions {
  from: string
  /** Image URL, or initials. Defaults to initials from `from`. */
  avatar?: string
  text: string
  /** Short label such as "2m". */
  time?: string
  onReply?: () => void
  onMarkRead?: () => void
}

export interface GooeyCallOptions extends GooeyPresetBaseOptions {
  title: string
  people: GooeyPresetPerson[]
  /** Defaults to "Ana, Leo and 2 others are in". */
  subtitle?: string
  /** When the call started; shows a live m:ss timer. */
  live?: Date
  onJoin: () => void
  onDecline?: () => void
}

export interface GooeyShareOptions extends GooeyPresetBaseOptions {
  from: string
  avatar?: string
  note?: string
  file: {
    name: string
    /** e.g. "2.4 MB" */
    size?: string
    /** e.g. "12 pages" */
    meta?: string
    /** Badge label; defaults to the file extension. */
    kind?: string
  }
  onOpen: () => void
}

export interface GooeyConnectionOptions extends Pick<GooeyPresetBaseOptions, 'id' | 'onDismiss' | 'sound'> {
  /** Seconds until the next retry; counts down in the pill. */
  retryIn?: number
  /** Defaults to "You're offline". */
  title?: string
}

export interface GooeyConnectionOnlineOptions {
  /** A count ("3 offline changes synced") or your own line. */
  synced?: number | string
  /** Defaults to "Back online". */
  title?: string
}

export interface GooeyAppUpdateOptions extends GooeyPresetBaseOptions {
  version: string
  notes: string[]
  /** Short line under the notes, e.g. download size or how long it takes ("18 MB · takes about a minute"). */
  detail?: string
  /** Defaults to "Update available". */
  title?: string
  onRestart: () => void
  onLater?: () => void
}

export interface GooeyPermissionOptions extends GooeyPresetBaseOptions {
  title: string
  text: string
  allowLabel?: string
  denyLabel?: string
  onAllow: () => void
  onDeny?: () => void
}

export interface GooeyPaymentOptions extends GooeyPresetBaseOptions {
  /** A number is formatted with `currency`; a string is shown as is. */
  amount: number | string
  /** ISO code for a numeric amount (default "USD"). */
  currency?: string
  from?: string
  /** Defaults to "Payment received". */
  title?: string
  receipt?: {
    id?: string
    /** e.g. "Visa ••4242" */
    method?: string
    href?: string
    onClick?: () => void
    /** Defaults to "Receipt". */
    label?: string
  }
}

export interface GooeyAchievementOptions extends GooeyPresetBaseOptions {
  title: string
  text?: string
  /** Shown in the gold badge. */
  badge?: string | number
  /** Last 7 days, oldest first; the last one is today (ringed). */
  days?: boolean[]
  best?: string | number
  /**
   * Confetti that shoots up from behind the card's top edge beside the title as the card opens.
   * `true` or omitted: the default palette (CSS vars `--gooey-confetti-1`..`5`);
   * a colour string: every piece that colour; an array: pieces cycle through it;
   * `false`: no confetti.
   */
  confetti?: boolean | string | string[]
}

export interface GooeyStepsOptions extends GooeyPresetBaseOptions {
  title: string
  steps: { label: string; done?: boolean }[]
  /** Index of the current step (default: the first step not done). */
  current?: number
  /** Shows "start →" on the current step. */
  onStart?: (index: number) => void
}

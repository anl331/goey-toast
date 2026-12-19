import { useState } from 'react'
import { gooeyToast } from 'goey-toast'
import type { GooeyToastOptions, GooeyToasterProps, AnimationPresetName } from 'goey-toast'
export type ToastType = 'default' | 'success' | 'error' | 'warning' | 'info'
import type { SiteTheme } from './site'

export type Position = NonNullable<GooeyToasterProps['position']>
export type SoundMode = 'off' | 'tones' | 'file'

export interface Builder {
  position: Position
  type: ToastType
  title: string
  hasDesc: boolean
  desc: string
  hasAction: boolean
  actionLabel: string
  /** null = the theme's default fill */
  fillColor: string | null
  hasBorder: boolean
  borderColor: string
  borderWidth: number
  displayDuration: number
  spring: boolean
  bounce: number
  preset: AnimationPresetName | null
  showProgress: boolean
  elevated: boolean
  closeOnEscape: boolean
  showTimestamp: boolean
  closeButton: false | 'top-left' | 'top-right'
  sound: SoundMode
  swipeToDismiss: boolean
  maxQueue: number
  queueOverflow: 'drop-oldest' | 'drop-newest'
  dir: 'ltr' | 'rtl'
}

export const BUILDER_DEFAULTS: Builder = {
  position: 'bottom-right',
  type: 'success',
  title: 'Changes saved',
  hasDesc: true,
  desc: 'Your changes have been saved and synced successfully.',
  hasAction: false,
  actionLabel: 'Undo',
  fillColor: null,
  hasBorder: false,
  borderColor: '#E0E0E0',
  borderWidth: 1.5,
  displayDuration: 4000,
  spring: true,
  bounce: 0.4,
  preset: null,
  showProgress: true,
  elevated: true,
  closeOnEscape: true,
  showTimestamp: true,
  closeButton: false,
  sound: 'tones',
  swipeToDismiss: true,
  maxQueue: Infinity,
  queueOverflow: 'drop-oldest',
  dir: 'ltr',
}

export function useBuilder() {
  const [b, setB] = useState<Builder>(BUILDER_DEFAULTS)
  const set = <K extends keyof Builder>(key: K, value: Builder[K]) => setB((prev) => ({ ...prev, [key]: value }))
  return { b, set, setB }
}

export function toasterProps(b: Builder, site: SiteTheme): GooeyToasterProps {
  return {
    position: b.position,
    theme: site,
    showProgress: b.showProgress,
    showTimestamp: b.showTimestamp,
    closeOnEscape: b.closeOnEscape,
    closeButton: b.closeButton,
    elevated: b.elevated,
    sound: b.sound === 'off' ? false : b.sound === 'file' ? '/notify.wav' : true,
    swipeToDismiss: b.swipeToDismiss,
    maxQueue: b.maxQueue,
    queueOverflow: b.queueOverflow,
    dir: b.dir,
  }
}

function toastOptions(b: Builder): GooeyToastOptions {
  const options: GooeyToastOptions = {}
  if (b.hasDesc && b.desc) options.description = b.desc
  if (b.hasAction && b.actionLabel) {
    options.action = { label: b.actionLabel, onClick: () => {}, successLabel: 'Done!' }
  }
  if (b.fillColor) options.fillColor = b.fillColor
  if (b.hasBorder && b.borderColor) {
    options.borderColor = b.borderColor
    options.borderWidth = b.borderWidth
  }
  if (b.displayDuration !== 4000) options.timing = { displayDuration: b.displayDuration }
  if (b.preset) {
    options.preset = b.preset
  } else {
    if (!b.spring) options.spring = false
    options.bounce = b.bounce
  }
  return options
}

export function fireBuilderToast(b: Builder) {
  const options = toastOptions(b)
  if (b.type === 'default') gooeyToast(b.title, options)
  else gooeyToast[b.type](b.title, options)
}

const q = (s: string) => `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`

/** Snippet with only non-default props. */
export function generateCode(b: Builder): string {
  const lines: string[] = []
  const props: string[] = []
  if (b.position !== 'bottom-right') props.push(`position="${b.position}"`)
  if (!b.elevated) props.push('elevated={false}')
  if (!b.showProgress) props.push('showProgress={false}')
  if (!b.showTimestamp) props.push('showTimestamp={false}')
  if (b.sound === 'off') props.push('sound={false}')
  else if (b.sound === 'file') props.push('sound="/notify.wav"')
  if (!b.closeOnEscape) props.push('closeOnEscape={false}')
  if (b.closeButton) props.push(`closeButton="${b.closeButton}"`)
  if (!b.swipeToDismiss) props.push('swipeToDismiss={false}')
  if (Number.isFinite(b.maxQueue)) props.push(`maxQueue={${b.maxQueue}}`)
  if (b.queueOverflow !== 'drop-oldest') props.push(`queueOverflow="${b.queueOverflow}"`)
  if (b.dir !== 'ltr') props.push(`dir="${b.dir}"`)
  lines.push(props.length ? `<GooeyToaster ${props.join(' ')} />` : '<GooeyToaster />')
  lines.push('')

  const body: string[] = []
  if (b.hasDesc && b.desc) body.push(`  description: ${q(b.desc)},`)
  if (b.hasAction && b.actionLabel) {
    body.push('  action: {', `    label: ${q(b.actionLabel)},`, '    onClick: () => {},', '  },')
  }
  if (b.fillColor) body.push(`  fillColor: '${b.fillColor}',`)
  if (b.hasBorder && b.borderColor) body.push(`  borderColor: '${b.borderColor}',`, `  borderWidth: ${b.borderWidth},`)
  if (b.preset) body.push(`  preset: '${b.preset}',`)
  else {
    if (!b.spring) body.push('  spring: false,')
    if (b.spring && b.bounce !== 0.4) body.push(`  bounce: ${b.bounce},`)
  }
  if (b.displayDuration !== 4000) body.push('  timing: {', `    displayDuration: ${b.displayDuration},`, '  },')

  const call = b.type === 'default' ? 'gooeyToast' : `gooeyToast.${b.type}`
  if (!body.length) lines.push(`${call}(${q(b.title)})`)
  else lines.push(`${call}(${q(b.title)}, {`, ...body, '})')
  return lines.join('\n')
}

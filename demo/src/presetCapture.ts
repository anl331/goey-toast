import { createNotificationPresets } from 'goey-toast/presets'
import type { GooeyToastProps } from 'goey-toast/internal'

/*
 * Notification presets, built by the library's own preset code, for toasts the
 * site renders standalone (hero, changelog). The api here only captures what a
 * preset would show; those toasts are inert, so their buttons never run.
 */
export type Captured = Pick<GooeyToastProps, 'title' | 'titleMeta' | 'type' | 'icon' | 'description'>
export type Presets = ReturnType<typeof createNotificationPresets>

const noop = () => {}

export function capture(run: (p: Presets) => unknown): Captured {
  let out: Captured = { title: '', type: 'default' }
  const api = { dismiss: noop, update: noop, updateQuietly: noop }
  run(createNotificationPresets({ ...api, show: (title, type, o) => ((out = { title, titleMeta: o.titleMeta, type, icon: o.icon, description: o.description }), 0) }))
  return out
}

export function captureUpdate(run: (p: Presets) => unknown): Partial<Captured> {
  let out: Partial<Captured> = {}
  const api = { show: () => 0, dismiss: noop, updateQuietly: noop }
  run(createNotificationPresets({ ...api, update: (_id, u) => (out = { title: u.title, titleMeta: u.titleMeta, type: u.type, icon: u.icon, description: u.description }) }))
  return out
}

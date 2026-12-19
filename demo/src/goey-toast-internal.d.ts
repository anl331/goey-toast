// Types for the internal toast component that vite.config.ts aliases to
// ../src/components/GooeyToast.tsx. Declared here so the demo's tsc does not
// type-check library sources under the demo's compiler settings.
declare module 'goey-toast/internal' {
  import type { FC, ReactNode } from 'react'
  import type { GooeyToastAction, GooeyToastClassNames, GooeyToastTimings, AnimationPresetName } from 'goey-toast'

  export type GooeyToastType = 'default' | 'success' | 'error' | 'warning' | 'info'
  export type GooeyToastPhase = 'loading' | GooeyToastType

  export interface GooeyToastProps {
    title: string
    /** Small muted label after the title, part of the pill (e.g. "v2.4"). */
    titleMeta?: string
    description?: ReactNode
    type: GooeyToastType
    action?: GooeyToastAction
    icon?: ReactNode
    phase: GooeyToastPhase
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
    /** Omit: without an id the toast never asks Sonner to dismiss anything. */
    toastId?: string | number
    /** 0–1; fills a loading pill with liquid */
    progress?: number
  }

  export const GooeyToast: FC<GooeyToastProps>
}

// The toast's type icons (../src/icons), aliased the same way.
declare module 'goey-toast/icons' {
  import type { FC } from 'react'
  type IconProps = { size?: number; className?: string }
  export const DefaultIcon: FC<IconProps>
  export const SuccessIcon: FC<IconProps>
  export const ErrorIcon: FC<IconProps>
  export const WarningIcon: FC<IconProps>
  export const InfoIcon: FC<IconProps>
}

// The notification presets' builders (../src/components/NotificationPresets),
// aliased the same way, so the hero can render presets outside Sonner.
declare module 'goey-toast/presets' {
  import type {
    GooeyToastOptions,
    GooeyToastUpdateOptions,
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
  } from 'goey-toast'
  import type { GooeyToastType } from 'goey-toast/internal'

  type Id = string | number
  export interface PresetApi {
    show: (title: string, type: GooeyToastType, options: GooeyToastOptions) => Id
    dismiss: (id: Id) => void
    update: (id: Id, options: GooeyToastUpdateOptions) => void
    updateQuietly: (id: Id, options: GooeyToastUpdateOptions) => void
  }
  export function createNotificationPresets(api: PresetApi): {
    message: (o: GooeyMessageOptions) => Id
    call: (o: GooeyCallOptions) => Id
    share: (o: GooeyShareOptions) => Id
    connection: ((o?: GooeyConnectionOptions) => Id) & { online: (id: Id, o?: GooeyConnectionOnlineOptions) => void }
    appUpdate: (o: GooeyAppUpdateOptions) => Id
    permission: (o: GooeyPermissionOptions) => Id
    payment: (o: GooeyPaymentOptions) => Id
    achievement: (o: GooeyAchievementOptions) => Id
    steps: (o: GooeyStepsOptions) => Id
  }
}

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

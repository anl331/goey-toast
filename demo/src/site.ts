import { useCallback, useEffect, useState } from 'react'
import { flushSync } from 'react-dom'
import type { GooeyToastOptions } from 'goey-toast'
import { gooKeyframes, GOO_DURATION } from './themeGoo'

/** Where the playground plays its toasts: inside the preview box or the page corner. */
export type ToastTarget = 'preview' | 'page'
const TARGET_KEY = 'gooey-playground-target'

/** The playground's toast target, remembered for the session only. */
export function useToastTarget() {
  const [target, setTargetState] = useState<ToastTarget>(() => {
    try {
      return sessionStorage.getItem(TARGET_KEY) === 'page' ? 'page' : 'preview'
    } catch {
      return 'preview'
    }
  })
  const setTarget = useCallback((t: ToastTarget) => {
    setTargetState(t)
    try {
      sessionStorage.setItem(TARGET_KEY, t)
    } catch {
      /* private mode */
    }
  }, [])
  return [target, setTarget] as const
}

export const VERSION = 'v1.0.0'
export const GITHUB_URL = 'https://github.com/anl331/goey-toast'
export const NPM_URL = 'https://www.npmjs.com/package/goey-toast'
export const COFFEE_URL = 'https://www.buymeacoffee.com/gxWiwwHU0P'

export function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export function failAfter(ms: number) {
  return new Promise((_, reject) => setTimeout(() => reject(new Error('Failed')), ms))
}

export const DEMO_DEFAULTS = {
  spring: true,
  bounce: 0.3,
  timing: {
    displayDuration: 5000,
  },
} satisfies GooeyToastOptions

export function useCopy() {
  const [copied, setCopied] = useState(false)
  const copy = (text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {})
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }
  return { copied, copy }
}

/* ------------------------------------------------------------------ */
/* Routing: '' = home, '#/docs', '#/changelog'                         */
/* ------------------------------------------------------------------ */

export type Page = 'home' | 'docs' | 'changelog'

function readPage(): Page {
  const h = window.location.hash
  if (h.startsWith('#/docs')) return 'docs'
  if (h.startsWith('#/changelog')) return 'changelog'
  return 'home'
}

export function usePage() {
  const [page, setPageState] = useState<Page>(readPage)
  useEffect(() => {
    const onHash = () => setPageState(readPage())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  const setPage = useCallback((next: Page) => {
    const hash = next === 'home' ? '' : `#/${next}`
    if (window.location.hash !== hash) {
      history.pushState(null, '', hash || window.location.pathname + window.location.search)
    }
    setPageState(next)
  }, [])
  return [page, setPage] as const
}

/* ------------------------------------------------------------------ */
/* Site theme: follows the OS until the user picks, then persisted.     */
/* ------------------------------------------------------------------ */

export type SiteTheme = 'light' | 'dark'
const STORAGE_KEY = 'gooey-site-theme'

function systemTheme(): SiteTheme {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function storedTheme(): SiteTheme | null {
  try {
    const v = localStorage.getItem(STORAGE_KEY)
    return v === 'light' || v === 'dark' ? v : null
  } catch {
    return null
  }
}

function applyTheme(theme: SiteTheme) {
  document.documentElement.dataset.theme = theme
  document.documentElement.style.colorScheme = theme
}

type ViewTransitionDoc = Document & {
  startViewTransition?: (cb: () => void) => { ready: Promise<void>; finished: Promise<void> }
}

export function useSiteTheme() {
  const [theme, setThemeState] = useState<SiteTheme>(() => storedTheme() ?? systemTheme())

  useEffect(() => {
    applyTheme(theme)
  }, [theme])

  // Follow the OS while the user hasn't chosen.
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => {
      if (!storedTheme()) setThemeState(mq.matches ? 'dark' : 'light')
    }
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  /** Switch theme with a spreading circle from `origin` (the toggle). */
  const setTheme = useCallback((next: SiteTheme, origin?: HTMLElement | null) => {
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {
      /* private mode */
    }
    const commit = () => {
      flushSync(() => setThemeState(next))
      applyTheme(next)
    }
    const doc = document as ViewTransitionDoc
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!doc.startViewTransition || reduced || !origin) {
      commit()
      return
    }
    const r = origin.getBoundingClientRect()
    const x = r.left + r.width / 2
    const y = r.top + r.height / 2
    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))
    // Gooey blob + droplets (path() keyframes); plain circle where path() clips aren't supported.
    const clipPath = CSS.supports('clip-path', "path('M0 0L1 0L1 1Z')")
      ? gooKeyframes(x, y, window.innerWidth, window.innerHeight)
      : [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`]
    // The view transition moves the knob; its own CSS slide must not also run
    // inside the live snapshot (that double move made it blink now and then).
    const root = document.documentElement
    root.classList.add('theme-switching')
    const transition = doc.startViewTransition(commit)
    transition.finished.finally(() => root.classList.remove('theme-switching')).catch(() => {})
    transition.ready
      .then(() => {
        document.documentElement.animate(
          { clipPath },
          {
            duration: GOO_DURATION,
            // Easing is baked into the sampled keyframes.
            easing: 'linear',
            pseudoElement: '::view-transition-new(root)',
          },
        )
      })
      .catch(() => {})
  }, [])

  return [theme, setTheme] as const
}

// Toasts use the opposite theme of the site (owner preference): light site,
// dark toasts and vice versa. false = toasts match the site.
export const INVERT_TOASTS = true
export const toastTone = (t: 'light' | 'dark'): 'light' | 'dark' => (INVERT_TOASTS ? (t === 'dark' ? 'light' : 'dark') : t)

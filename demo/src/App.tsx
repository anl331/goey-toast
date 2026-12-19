import { useEffect, useRef, useState } from 'react'
import type { MouseEvent } from 'react'
import { GooeyToaster } from 'goey-toast'
import { Analytics } from '@vercel/analytics/react'
import 'goey-toast/styles.css'
import './App.css'
import { Home } from './Home'
import { Docs } from './Docs'
import { Changelog } from './Changelog'
import { GithubIcon, NpmIcon, MenuIcon, CloseIcon, SunIcon, MoonIcon } from './icons'
import { usePage, useSiteTheme, useToastTarget, VERSION, GITHUB_URL, NPM_URL, COFFEE_URL } from './site'
import type { Page } from './site'
import { useBuilder, toasterProps } from './builder'
import { prepareGoo } from './themeGoo'

function App() {
  const [page, setPage] = usePage()
  const [siteTheme, setSiteTheme] = useSiteTheme()
  const [toastTarget, setToastTarget] = useToastTarget()
  const { b, set, setB } = useBuilder()
  const [menuOpen, setMenuOpen] = useState(false)
  // At the very top the nav is see-through (no backdrop), so hero toasts that
  // drift up into its area read naturally; it gets its background once scrolled.
  const [atTop, setAtTop] = useState(() => window.scrollY < 4)
  useEffect(() => {
    const on = () => setAtTop(window.scrollY < 4)
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  const toggleRef = useRef<HTMLButtonElement>(null)
  const pendingScroll = useRef<string | null>(null)

  // Build the goo theme-switch frames while idle (after load and after
  // resizes), so a click starts the animation instantly.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const idle = (fn: () => void) => (window.requestIdleCallback ? window.requestIdleCallback(fn, { timeout: 2000 }) : setTimeout(fn, 200))
    const warm = () => {
      const el = toggleRef.current
      if (!el) return
      const r = el.getBoundingClientRect()
      prepareGoo(r.left + r.width / 2, r.top + r.height / 2, window.innerWidth, window.innerHeight)
    }
    idle(warm)
    const onResize = () => {
      clearTimeout(timer)
      timer = setTimeout(() => idle(warm), 250)
    }
    window.addEventListener('resize', onResize)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('resize', onResize)
    }
  }, [])

  useEffect(() => {
    if (pendingScroll.current) {
      const id = pendingScroll.current
      pendingScroll.current = null
      requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }))
    } else {
      window.scrollTo(0, 0)
    }
  }, [page])

  const goPlayground = () => {
    setMenuOpen(false)
    if (page !== 'home') {
      pendingScroll.current = 'playground'
      setPage('home')
    } else {
      document.getElementById('playground')?.scrollIntoView({ behavior: 'smooth' })
    }
  }

  const link = (target: Page) => ({
    href: target === 'home' ? '#' : `#/${target}`,
    'aria-current': page === target ? ('page' as const) : undefined,
    onClick: (e: MouseEvent) => {
      e.preventDefault()
      setMenuOpen(false)
      setPage(target)
    },
  })

  return (
    <>
      <Analytics />
      {/* On the home page the playground can host the toaster inside its preview box instead. */}
      {!(page === 'home' && toastTarget === 'preview') && <GooeyToaster {...toasterProps(b, siteTheme)} />}
      <a className="skip-link" href="#main">Skip to content</a>

      <header className={`site-nav${page !== 'home' ? ' site-nav--ruled' : ''}`} data-top={(atTop && page === 'home') || undefined}>
        <div className="container nav-inner">
          <a className="brand" {...link('home')} aria-label="gooey-toast home">
            <img className="brand-mark" src="/mascot-256.png" alt="" width={28} height={28} />
            <span className="brand-name">gooey-toast</span>
            <span className="brand-version">{VERSION}</span>
          </a>

          <nav className="nav-links" aria-label="Main">
            <a href="#playground" className="nav-link" onClick={(e) => { e.preventDefault(); goPlayground() }}>Playground</a>
            <a className="nav-link" {...link('docs')}>Docs</a>
            <a className="nav-link" {...link('changelog')}>Changelog</a>
            <a className="star-btn" href={GITHUB_URL} target="_blank" rel="noopener noreferrer">
              <GithubIcon /> Star on GitHub
            </a>
            <a className="star-btn star-btn--icon" href={NPM_URL} target="_blank" rel="noopener noreferrer" aria-label="gooey-toast on npm">
              <NpmIcon />
            </a>
          </nav>

          <div className="nav-end">
            {/* One button: a click anywhere flips the theme; the sun/moon shows the current one. */}
            <button
              ref={toggleRef}
              type="button"
              className="theme-toggle"
              aria-label={siteTheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              onClick={() => setSiteTheme(siteTheme === 'dark' ? 'light' : 'dark', toggleRef.current)}
            >
              <span className="theme-knob" aria-hidden="true" />
              <span className="theme-opt" data-active={siteTheme === 'light'} aria-hidden="true"><SunIcon /></span>
              <span className="theme-opt" data-active={siteTheme === 'dark'} aria-hidden="true"><MoonIcon /></span>
            </button>
            <button type="button" className="menu-btn" onClick={() => setMenuOpen((v) => !v)} aria-label="Menu" aria-expanded={menuOpen}>
              {menuOpen ? <CloseIcon /> : <MenuIcon />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <nav className="mobile-menu" aria-label="Mobile">
            <a href="#playground" onClick={(e) => { e.preventDefault(); goPlayground() }}>Playground</a>
            <a {...link('docs')}>Docs</a>
            <a {...link('changelog')}>Changelog</a>
            <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer"><GithubIcon /> Star on GitHub</a>
            <a href={NPM_URL} target="_blank" rel="noopener noreferrer"><NpmIcon /> npm</a>
          </nav>
        )}
      </header>

      {page === 'home' && <Home setPage={setPage} siteTheme={siteTheme} b={b} set={set} setB={setB} toastTarget={toastTarget} setToastTarget={setToastTarget} />}
      {page === 'docs' && <Docs />}
      {page === 'changelog' && <Changelog />}

      <footer className="site-footer">
        <div className="container footer-inner">
          <div className="footer-left">
            <span>MIT · Built on Sonner and Motion</span>
            <span className="footer-also">
              Also check out{' '}
              <a href="https://gooey-search-tabs.vercel.app" target="_blank" rel="noopener noreferrer">gooey-search-tabs</a>{' '}
              — a morphing search bar with animated tabs for React.
            </span>
          </div>
          <div className="footer-links">
            <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer">GitHub</a>
            <a href={NPM_URL} target="_blank" rel="noopener noreferrer">npm</a>
            <a href={COFFEE_URL} target="_blank" rel="noopener noreferrer">Buy me a coffee</a>
          </div>
        </div>
      </footer>
    </>
  )
}

export default App

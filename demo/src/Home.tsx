import { HeroField } from './HeroField'
import { RotatingHeadline } from './Headline'
import { Playground } from './Playground'
import { ArrowRightIcon, CheckIcon, CopyIcon } from './icons'
import { useCopy, VERSION } from './site'
import type { Page, SiteTheme, ToastTarget } from './site'
import type { Builder } from './builder'

interface HomeProps {
  setPage: (p: Page) => void
  siteTheme: SiteTheme
  b: Builder
  set: <K extends keyof Builder>(key: K, value: Builder[K]) => void
  setB: (fn: (prev: Builder) => Builder) => void
  toastTarget: ToastTarget
  setToastTarget: (t: ToastTarget) => void
}

const INSTALL = 'npm i goey-toast'

// Hero CTA: glide to the Playground preview, then click its Success example
// once the preview is on screen, so the toast lands where it can be seen.
function playSuccess() {
  const preview = document.querySelector('#playground .preview')
  const chip = document.querySelector<HTMLButtonElement>('#playground .chips .chip')
  if (!preview || !chip) return
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  preview.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' })
  let done = false
  const go = () => {
    if (done) return
    done = true
    io.disconnect()
    clearTimeout(fallback)
    chip.click()
  }
  const io = new IntersectionObserver(([e]) => e.intersectionRatio >= 0.9 && go(), { threshold: 0.9 })
  io.observe(preview)
  const fallback = setTimeout(go, 1500) // ponytail: in case the preview never reaches 90% (tiny screens)
}

export function Home({ setPage, siteTheme, b, set, setB, toastTarget, setToastTarget }: HomeProps) {
  const install = useCopy()
  return (
    <main id="main">
      <HeroField>
          <div className="hero-copy">
            <span className="hero-pill">{VERSION} · Elevated by default · liquid uploads</span>
            <RotatingHeadline />
            <p className="hero-lede">
              Morphing, gooey notifications for React. Pill to blob and back, promise and upload tracking, every color a CSS variable.
            </p>
            <div className="hero-actions">
              <button type="button" className="install" onClick={() => install.copy(INSTALL)} aria-label={`Copy install command: ${INSTALL}`}>
                <span className="install-prompt">$</span>
                <span className="install-cmd">{INSTALL}</span>
                <span className="install-icon">{install.copied ? <CheckIcon size={16} /> : <CopyIcon />}</span>
              </button>
              <button type="button" className="btn-outline" onClick={playSuccess}>
                Fire a toast <ArrowRightIcon />
              </button>
            </div>
            <p className="hero-meta">
              <span title={'(yes, one "o" — the extra goo is already inside)'}>React 18+ · motion ≥ 11.11.12 · ~16 kB gzip</span>
              {' · '}
              <a
                href="#/docs"
                onClick={(e) => {
                  e.preventDefault()
                  setPage('docs')
                }}
              >
                Read the docs
              </a>
            </p>
            <p className="hero-hint" aria-hidden="true">psst: click anywhere up here</p>
            <span className="sr-only" aria-live="polite">{install.copied ? 'Copied to clipboard' : ''}</span>
          </div>
      </HeroField>

      <div className="container">
        <Playground b={b} set={set} setB={setB} siteTheme={siteTheme} toastTarget={toastTarget} setToastTarget={setToastTarget} />

        <section className="features" aria-label="Features">
          <div className="feature">
            <span className="eyebrow">01 · Goo</span>
            <h3>Pill to blob and back</h3>
            <p>A spring-driven morph with presets from subtle to bouncy, and a calm path for reduced motion.</p>
          </div>
          <div className="feature">
            <span className="eyebrow">02 · Elevated</span>
            <h3>Flat or elevated</h3>
            <p>Sheen, beveled dots and raised buttons by default; one prop switches to flat. Every color is a CSS variable.</p>
          </div>
          <div className="feature">
            <span className="eyebrow">03 · Accessible</span>
            <h3>Read once, reachable</h3>
            <p>One live announcer, AA contrast in both themes, keyboard focus rings and touch-sized close buttons.</p>
          </div>
        </section>
      </div>
    </main>
  )
}

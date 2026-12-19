import type { ReactNode } from 'react'
import { useCopy } from './site'

// Tiny highlighter: comments, strings, keywords, JSX tags, called functions.
const TOKEN = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|'[^'\n]*'|"[^"\n]*"|`[^`]*`|<\/?[A-Za-z][\w.]*|\/?>|\b(?:import|from|export|default|const|function|return|interface|true|false|null)\b|\b[A-Za-z_$][\w$]*(?=\())/g
const KEYWORDS = new Set(['import', 'from', 'export', 'default', 'const', 'function', 'return', 'interface'])
const LITERALS = new Set(['true', 'false', 'null'])

function highlight(code: string): ReactNode[] {
  const out: ReactNode[] = []
  let last = 0
  let i = 0
  for (const m of code.matchAll(TOKEN)) {
    const t = m[0]
    const at = m.index ?? 0
    if (at > last) out.push(code.slice(last, at))
    let cls = 'tk-fn'
    if (t.startsWith('//') || t.startsWith('/*')) cls = 'tk-comment'
    else if (t[0] === "'" || t[0] === '"' || t[0] === '`') cls = 'tk-str'
    else if (t === '>' || t === '/>') cls = 'tk-punct'
    else if (t[0] === '<') {
      out.push(<span key={i++} className="tk-punct">{t.startsWith('</') ? '</' : '<'}</span>)
      out.push(<span key={i++} className="tk-tag">{t.replace(/^<\/?/, '')}</span>)
      last = at + t.length
      continue
    } else if (KEYWORDS.has(t)) cls = 'tk-kw'
    else if (LITERALS.has(t)) cls = 'tk-lit'
    out.push(<span key={i++} className={cls}>{t}</span>)
    last = at + t.length
  }
  if (last < code.length) out.push(code.slice(last))
  return out
}

export function CodeBlock({ code, copy = true, className = '' }: { code: string; copy?: boolean; className?: string }) {
  const c = useCopy()
  return (
    <div className={`code ${className}`}>
      <pre><code>{highlight(code)}</code></pre>
      {copy && (
        <button type="button" className="code-copy" onClick={() => c.copy(code)} aria-label="Copy code">
          {c.copied ? 'Copied' : 'Copy'}
        </button>
      )}
    </div>
  )
}

export function Inline({ children }: { children: ReactNode }) {
  return <code className="inline-code">{children}</code>
}

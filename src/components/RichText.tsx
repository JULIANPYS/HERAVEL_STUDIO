import { Fragment, type ReactNode } from 'react'

/**
 * Renders the simple text format used in the admin:
 * blank line = new paragraph, "## " = subtitle, "### " = small subtitle, "- " = list item,
 * **bold**, and {field} placeholders (filled by `fill`).
 */
type Props = { text: string; fill?: (key: string) => ReactNode | null; className?: string }

function inline(s: string, fill: Props['fill'], k: string): ReactNode[] {
  return s.split(/(\*\*[^*]+\*\*|\{\w+\})/g).map((part, i) => {
    if (/^\*\*[^*]+\*\*$/.test(part)) return <strong key={`${k}-${i}`} className="font-semibold text-carbon">{part.slice(2, -2)}</strong>
    const m = part.match(/^\{(\w+)\}$/)
    if (m && fill) { const v = fill(m[1]); if (v !== null) return <Fragment key={`${k}-${i}`}>{v}</Fragment> }
    return <Fragment key={`${k}-${i}`}>{part}</Fragment>
  })
}

export default function RichText({ text, fill, className = '' }: Props) {
  const blocks = text.replace(/\r\n/g, '\n').split(/\n{2,}/).map((b) => b.trim()).filter(Boolean)
  return (
    <div className={className}>
      {blocks.map((b, i) => {
        const k = String(i)
        if (b.startsWith('## ')) return <h2 key={k} className="mt-10 text-[28px] text-carbon">{inline(b.slice(3), fill, k)}</h2>
        if (b.startsWith('### ')) return <h3 key={k} className="mt-8 font-sans text-[15px] font-semibold text-sage-deep">{inline(b.slice(4), fill, k)}</h3>
        const lines = b.split('\n')
        if (lines.every((l) => l.startsWith('- '))) {
          return (
            <ul key={k} className="mt-3 space-y-2">
              {lines.map((l, j) => <li key={j} className="flex gap-3"><span aria-hidden className="mt-[9px] size-[6px] shrink-0 rotate-45 border border-gold" /><span>{inline(l.slice(2), fill, `${k}-${j}`)}</span></li>)}
            </ul>
          )
        }
        return <p key={k} className="mt-3">{lines.map((l, j) => <Fragment key={j}>{j > 0 && <br />}{inline(l, fill, `${k}-${j}`)}</Fragment>)}</p>
      })}
    </div>
  )
}

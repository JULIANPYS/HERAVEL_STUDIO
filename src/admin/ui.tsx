import type { ReactNode } from 'react'

export function Card({ title, hint, children, actions }: { title?: string; hint?: string; children: ReactNode; actions?: ReactNode }) {
  return (
    <section className="bg-ivory p-[clamp(18px,2.6vw,30px)] shadow-[0_20px_60px_-40px_rgba(0,0,0,.4)]">
      {(title || actions) && (
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>{title && <h2 className="text-[26px]">{title}</h2>}{hint && <p className="mt-1 max-w-[70ch] text-[14px] text-carbon/60">{hint}</p>}</div>
          {actions}
        </div>
      )}
      <div className={title || actions ? 'mt-5' : ''}>{children}</div>
    </section>
  )
}

export const labelCls = 'block text-[13px] font-medium text-carbon/70'
export const inputCls = 'field'
export const areaCls = 'mt-1 w-full resize-y border border-carbon/20 bg-white/60 px-3 py-2.5 text-[15px] leading-relaxed outline-none focus:border-gold-deep'

export function Btn({ kind = 'ghost', className = '', ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { kind?: 'primary' | 'ghost' | 'danger' | 'gold' }) {
  const k = {
    primary: 'bg-carbon text-ivory hover:bg-sage-deep',
    gold: 'bg-gold text-carbon hover:bg-gold-deep hover:text-ivory',
    ghost: 'border border-carbon/20 hover:border-gold',
    danger: 'border border-[#9a3b2f]/40 text-[#9a3b2f] hover:bg-[#9a3b2f] hover:text-ivory',
  }[kind]
  return <button type="button" {...p} className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-full px-5 text-[14px] font-medium transition-colors disabled:pointer-events-none disabled:opacity-40 ${k} ${className}`} />
}

export function Toggle({ on, onChange, label, disabled }: { on: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={on} disabled={disabled} onClick={() => onChange(!on)}
      className="inline-flex min-h-10 items-center gap-3 text-[14px] disabled:opacity-50">
      <span className={`relative h-6 w-11 rounded-full transition-colors ${on ? 'bg-sage-deep' : 'bg-carbon/20'}`}>
        <span className={`absolute top-0.5 size-5 rounded-full bg-ivory shadow transition-[left] ${on ? 'left-[22px]' : 'left-0.5'}`} />
      </span>
      {label}
    </button>
  )
}

export function Badge({ tone, children }: { tone: 'ok' | 'muted' | 'gold' | 'new'; children: ReactNode }) {
  const c = { ok: 'bg-sage-deep/12 text-sage-deep', muted: 'bg-carbon/8 text-carbon/55', gold: 'bg-gold/20 text-gold-deep', new: 'bg-[#9a3b2f]/10 text-[#9a3b2f]' }[tone]
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[12px] font-medium ${c}`}>{children}</span>
}

export function Status({ msg }: { msg: { kind: 'ok' | 'err'; text: string } | null }) {
  if (!msg) return null
  return <p role={msg.kind === 'err' ? 'alert' : 'status'} className={`text-[14px] ${msg.kind === 'err' ? 'text-[#9a3b2f]' : 'text-sage-deep'}`}>{msg.text}</p>
}

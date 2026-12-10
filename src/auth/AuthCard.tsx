import type { ReactNode } from 'react'

/** The framed ivory card used by the sign-in pages: like a printed reply card. */
export default function AuthCard({ kicker, title, intro, children }: { kicker?: string; title: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <section className="paper min-h-[86svh] px-[max(4vw,14px)] pb-24 pt-[clamp(110px,12vw,150px)]">
      <div className="relative mx-auto max-w-[460px] bg-ivory p-8 shadow-[0_30px_80px_-40px_rgba(0,0,0,.45)] sm:p-11">
        <div aria-hidden className="pointer-events-none absolute inset-[8px] border border-gold/50" />
        <div className="relative">
          {kicker && <p className="text-center font-script text-[34px] leading-none text-gold-deep">{kicker}</p>}
          <h1 className="mt-1 text-center text-[clamp(32px,4vw,40px)]">{title}</h1>
          <div className="rule mx-auto mt-4 w-40" aria-hidden><i /></div>
          {intro && <div className="mt-5 text-center text-[15px] text-carbon/70">{intro}</div>}
          <div className="mt-7">{children}</div>
        </div>
      </div>
    </section>
  )
}

export const primaryBtn = 'min-h-12 w-full rounded-full bg-carbon text-[15px] font-medium text-ivory transition-colors hover:bg-sage-deep disabled:opacity-60'
export const linkBtn = 'min-h-11 text-[14px] font-medium text-gold-deep underline underline-offset-4'
export const labelCls = 'block text-[13px] font-medium text-carbon/70'

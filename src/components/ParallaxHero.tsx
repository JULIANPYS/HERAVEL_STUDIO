import { useCallback, useRef } from 'react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import { asset } from '../asset'
import { useLang, useSettings } from '../content/hooks'
import { tr } from '../content/types'
import { useFrameLoop, useReducedMotion } from '../useScrollFx'

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

/**
 * "The invitation opens": an arched window that widens into a full-bleed photograph as you scroll,
 * while the title, the symbol and two floating photographs drift away at different depths.
 * The pointer adds a slight depth tilt on desktop. Static composition under prefers-reduced-motion.
 */
export default function ParallaxHero() {
  const { t } = useTranslation()
  const lang = useLang()
  const settings = useSettings()
  const heroTitle = tr(settings, 'heroTitle', lang) || t('hero.title')
  const reduced = useReducedMotion()
  const root = useRef<HTMLElement>(null)
  const win = useRef<HTMLDivElement>(null)
  const img = useRef<HTMLImageElement>(null)
  const line = useRef<HTMLDivElement>(null)
  const title = useRef<HTMLDivElement>(null)
  const floats = useRef<(HTMLDivElement | null)[]>([])
  const veil = useRef<HTMLDivElement>(null)
  const hint = useRef<HTMLDivElement>(null)

  const frame = useCallback(({ mx, my }: { mx: number; my: number }) => {
    const el = root.current; if (!el || !win.current) return
    const r = el.getBoundingClientRect()
    const vw = el.clientWidth, vh = window.innerHeight
    if (r.bottom < 0 || r.top > vh) return
    const p = clamp(-r.top / Math.max(1, r.height - vh))
    const e = ease(clamp(p / 0.78))
    const narrow = vw < 640
    const w0 = narrow ? vw * 0.78 : Math.min(500, vw * 0.4)
    const t0 = vh * (narrow ? 0.5 : 0.46)
    const w = lerp(w0, vw, e), top = lerp(t0, 0, e), side = (vw - w) / 2
    const rad = lerp(w0 / 2, 0, e)
    const clip = `inset(${top}px ${side}px 0px ${side}px round ${rad}px ${rad}px 0 0)`
    win.current.style.clipPath = clip
    ;(win.current.style as CSSStyleDeclaration & { webkitClipPath: string }).webkitClipPath = clip
    if (img.current) img.current.style.transform = `translate3d(${mx * -14 * (1 - e)}px, ${my * -10 * (1 - e) + p * vh * 0.08}px, 0) scale(${lerp(1.22, 1.04, e)})`
    if (line.current) {
      line.current.style.cssText = `left:${side - 12}px;width:${w + 24}px;top:${top - 12}px;bottom:0;border-radius:${rad + 12}px ${rad + 12}px 0 0;opacity:${0.7 * (1 - e * 1.6)}`
    }
    if (title.current) title.current.style.transform = `translate3d(${mx * 8}px, ${-e * vh * 0.32 + my * 5}px, 0)`
    if (title.current) title.current.style.opacity = String(clamp(1 - e * 1.7))
    floats.current.forEach((f, i) => {
      if (!f) return
      const depth = i === 0 ? 0.9 : 1.35
      f.style.transform = `translate3d(${mx * 22 * depth}px, ${-p * vh * 0.7 * depth + my * 16 * depth}px, 0) rotate(${(i ? 4 : -5) + mx * 2}deg)`
      f.style.opacity = String(clamp(1 - e * 1.4))
    })
    if (veil.current) veil.current.style.opacity = String(clamp((p - 0.62) / 0.28))
    if (veil.current) veil.current.style.transform = `translate3d(0, ${(1 - clamp((p - 0.62) / 0.3)) * 40}px, 0)`
    if (hint.current) hint.current.style.opacity = String(clamp(1 - p * 6))
  }, [])

  useFrameLoop(frame, !reduced)

  const floatImgs = ['img/bodas.webp', 'img/quinceaneras.webp']

  return (
    <section ref={root} className={`relative ${reduced ? 'h-[100svh] min-h-[640px]' : 'h-[260vh]'}`} aria-label={heroTitle}>
      <div className="paper sticky top-0 h-[100svh] min-h-[560px] overflow-hidden">
        {/* floating photographs, two depths */}
        {floatImgs.map((src, i) => (
          <div
            key={src}
            ref={(n) => { floats.current[i] = n }}
            aria-hidden
            className={`absolute hidden w-[clamp(120px,13vw,190px)] md:block ${i === 0 ? 'left-[7%] top-[52%]' : 'right-[8%] top-[64%]'}`}
            style={{ willChange: 'transform' }}
          >
            <div className="arch aspect-[4/5.3] shadow-[0_24px_50px_-28px_rgba(31,36,33,.55)]"><img src={asset(src)} alt="" className="h-full w-full object-cover" /></div>
          </div>
        ))}

        {/* title layer */}
        <div ref={title} className="absolute inset-x-0 top-[clamp(92px,13vh,130px)] z-10 px-[max(5vw,16px)] text-center" style={{ willChange: 'transform, opacity' }}>
          <img src={asset('brand/heravel-simbolo.webp')} alt="" aria-hidden className="mx-auto h-[clamp(48px,6.5vh,72px)] w-auto" />
          <h1 className="mx-auto mt-4 max-w-[22ch] text-[clamp(36px,5.6vh,64px)] text-carbon">{heroTitle}</h1>
          <p className="mx-auto mt-3 hidden max-w-[54ch] text-[clamp(15px,1.9vh,17px)] text-carbon/70 sm:block">{tr(settings, 'heroLead', lang) || t('hero.lead')}</p>
          {reduced && (
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link to="/contact" className="rounded-full bg-carbon px-7 py-3.5 text-[14.5px] font-medium text-ivory">{t('hero.primary')}</Link>
              <Link to="/services" className="rounded-full border border-carbon/25 px-7 py-3.5 text-[14.5px] font-medium">{t('hero.secondary')}</Link>
            </div>
          )}
        </div>

        {/* gold outline that follows the window */}
        <div ref={line} aria-hidden className="pointer-events-none absolute z-20 border border-b-0 border-gold"
          style={reduced ? { display: 'none' } : undefined} />

        {/* the window: full-screen photo clipped to an arch */}
        <div
          ref={win}
          className="absolute inset-0 z-10 overflow-hidden"
          style={reduced ? { clipPath: 'inset(46% 30% 0 30% round 999px 999px 0 0)' } : { willChange: 'clip-path' }}
        >
          <img ref={img} src={asset('img/hero.webp')} alt="" fetchPriority="high" className="h-full w-full object-cover object-[50%_60%]" style={{ willChange: 'transform' }} />
          <div ref={veil} className="absolute inset-0 flex items-end bg-gradient-to-t from-carbon/85 via-carbon/40 to-transparent opacity-0">
            <div className="mx-auto w-full max-w-[1240px] px-[max(5vw,16px)] pb-[clamp(48px,10vh,110px)] text-ivory">
              <p className="font-script text-[clamp(30px,3.6vw,44px)] leading-none text-gold">{t('home.kicker')}</p>
              <h2 className="mt-3 max-w-[16ch] text-[clamp(38px,5.4vw,72px)] text-ivory">{t('home.reveal')}</h2>
              <p className="mt-4 max-w-[46ch] text-[17px] text-ivory/85">{t('home.revealText')}</p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link to="/contact" className="rounded-full bg-gold px-7 py-3.5 text-[14.5px] font-medium text-carbon transition-colors hover:bg-ivory">{t('hero.primary')}</Link>
                <Link to="/services" className="rounded-full border border-ivory/50 px-7 py-3.5 text-[14.5px] font-medium text-ivory transition-colors hover:border-gold hover:text-gold">{t('hero.secondary')}</Link>
              </div>
            </div>
          </div>
        </div>

        <div ref={hint} aria-hidden className="absolute bottom-5 left-1/2 z-30 -translate-x-1/2 text-center text-[12px] tracking-[.2em] text-ivory" style={reduced ? { display: 'none' } : undefined}>
          <span className="mx-auto block h-9 w-px animate-pulse bg-ivory/80" />
        </div>
      </div>
    </section>
  )
}

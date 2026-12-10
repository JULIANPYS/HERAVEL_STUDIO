import { useCallback, useRef, type ReactNode } from 'react'
import { useFrameLoop, useReducedMotion } from '../useScrollFx'

/** Moves its child vertically by (distance from viewport centre) × depth. Negative depth moves against the scroll. */
export default function Parallax({ depth, className = '', children }: { depth: number; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const frame = useCallback(() => {
    const el = ref.current; if (!el) return
    const r = el.parentElement!.getBoundingClientRect()
    const vh = window.innerHeight
    if (r.bottom < -200 || r.top > vh + 200) return
    const d = (r.top + r.height / 2 - vh / 2) * depth
    el.style.transform = `translate3d(0, ${d.toFixed(1)}px, 0)`
  }, [depth])
  useFrameLoop(frame, !reduced)
  return <div ref={ref} className={className} style={{ willChange: 'transform' }}>{children}</div>
}

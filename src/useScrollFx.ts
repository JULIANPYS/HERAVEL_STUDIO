import { useEffect, useState } from 'react'

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function useReducedMotion() {
  const [r, setR] = useState(prefersReducedMotion)
  useEffect(() => {
    const m = window.matchMedia('(prefers-reduced-motion: reduce)')
    const on = () => setR(m.matches)
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])
  return r
}

/**
 * Runs `frame` on every animation frame while the page scrolls or the pointer moves.
 * Pointer values are smoothed (mx, my in -1..1). One rAF loop, no React re-renders.
 */
export function useFrameLoop(frame: (s: { mx: number; my: number }) => void, active = true) {
  useEffect(() => {
    if (!active) return
    let raf = 0, tx = 0, ty = 0, mx = 0, my = 0, running = true
    const fine = window.matchMedia('(pointer: fine)').matches
    const onMove = (e: PointerEvent) => { tx = (e.clientX / innerWidth) * 2 - 1; ty = (e.clientY / innerHeight) * 2 - 1 }
    if (fine) window.addEventListener('pointermove', onMove, { passive: true })
    const tick = () => {
      if (!running) return
      mx += (tx - mx) * 0.06; my += (ty - my) * 0.06
      frame({ mx, my })
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => { running = false; cancelAnimationFrame(raf); window.removeEventListener('pointermove', onMove) }
  }, [frame, active])
}

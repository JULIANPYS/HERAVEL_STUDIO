import { useEffect } from 'react'

/**
 * Adds `.in` to every `.reveal` element once it scrolls into view. Re-runs when `key` (the route) changes,
 * and also watches elements that appear later (content loaded from the database, gallery filters).
 */
export function useReveal(key?: string) {
  useEffect(() => {
    const pending = () => document.querySelectorAll<HTMLElement>('.reveal:not(.in)')
    if (!('IntersectionObserver' in window)) { pending().forEach((e) => e.classList.add('in')); return }
    const io = new IntersectionObserver(
      (entries) => entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target) } }),
      { rootMargin: '0px 0px -8% 0px', threshold: 0.12 },
    )
    const watched = new WeakSet<Element>()
    const scan = () => pending().forEach((e) => { if (!watched.has(e)) { watched.add(e); io.observe(e) } })
    scan()
    let queued = 0
    const mo = new MutationObserver(() => { if (!queued) queued = requestAnimationFrame(() => { queued = 0; scan() }) })
    mo.observe(document.body, { childList: true, subtree: true })
    return () => { io.disconnect(); mo.disconnect(); cancelAnimationFrame(queued) }
  }, [key])
}

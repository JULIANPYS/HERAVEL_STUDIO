import type { LegalDoc } from '../legal/types'

/** Converts a code template into the plain text format stored in legal_pages.body_*. */
export const legalToText = (d: LegalDoc) => [d.intro, ...d.sections.map((s) => {
  const out: string[] = [`## ${s.h}`]; let list: string[] = []
  const flush = () => { if (list.length) { out.push(list.join('\n')); list = [] } }
  s.p.forEach((p) => { if (p.startsWith('- ')) list.push(p); else { flush(); out.push(p) } }); flush()
  return out.join('\n\n')
})].join('\n\n')

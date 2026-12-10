export type LegalSection = { h: string; p: string[] }
export type LegalDoc = { title: string; intro: string; sections: LegalSection[] }
export const legalKeys = ['privacy', 'terms', 'cookies', 'accessibility', 'notice'] as const
export type LegalKey = (typeof legalKeys)[number]

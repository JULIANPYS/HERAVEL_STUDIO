export const routes = { home: '/', services: '/services', gallery: '/gallery', quote: '/quote', about: '/about', contact: '/contact' } as const
export type RouteKey = keyof typeof routes
export const navKeys: RouteKey[] = ['home', 'services', 'gallery', 'quote', 'about', 'contact']

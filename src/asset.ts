// Public files resolved against Vite's base, so paths work at any deploy root.
export const asset = (p: string) => `${import.meta.env.BASE_URL}${p}`

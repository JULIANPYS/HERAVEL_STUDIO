/** Sample content (testimonials) is shown only in development and in the preview build, never in production. */
export const SHOW_SAMPLES = import.meta.env.DEV || import.meta.env.VITE_PREVIEW === '1'

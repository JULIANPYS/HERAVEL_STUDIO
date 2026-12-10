// SAMPLE TESTIMONIALS. Not real clients. Shown only in development/preview (see sample.ts).
// Replace with real, signed-off client quotes before setting `sample: false`.
export type Testimonial = { quote: { en: string; es: string }; name: string; event: { en: string; es: string }; sample: boolean }
export const testimonials: Testimonial[] = [
  { sample: true, name: 'Camila & Andrés', event: { en: 'Wedding · sample', es: 'Boda · ejemplo' },
    quote: { en: 'They understood exactly what we imagined, and on the day we did not have to think about a single thing.', es: 'Entendieron exactamente lo que imaginábamos y el día de la boda no tuvimos que pensar en nada.' } },
  { sample: true, name: 'Familia Restrepo', event: { en: 'Golden anniversary · sample', es: 'Bodas de oro · ejemplo' },
    quote: { en: 'Our parents cried from the first moment. Every detail told their fifty years together.', es: 'Nuestros padres se emocionaron desde el primer momento. Cada detalle contaba sus cincuenta años juntos.' } },
  { sample: true, name: 'Valentina', event: { en: 'Quinceañera · sample', es: 'Quinceañera · ejemplo' },
    quote: { en: 'The waltz, the lights, the flowers: it felt like a dream, and it was calm from beginning to end.', es: 'El vals, las luces, las flores: fue como un sueño, y todo con mucha calma de principio a fin.' } },
  { sample: true, name: 'Laura & Daniel', event: { en: 'Baby shower · sample', es: 'Baby shower · ejemplo' },
    quote: { en: 'A gentle, beautiful afternoon. Our guests still talk about the table.', es: 'Una tarde tranquila y preciosa. Nuestros invitados todavía hablan de la mesa.' } },
]

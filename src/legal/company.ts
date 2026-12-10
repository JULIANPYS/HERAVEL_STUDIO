/**
 * Business details used by the legal pages and the footer.
 * Fill these in once they exist. Empty values show as "pending" on the legal pages.
 * Do NOT put a personal home address here.
 */
export const company = {
  brand: 'Héravel Event Studio',
  legalName: '',            // e.g. "Héravel Event Studio LLC" once registered with Florida Sunbiz
  address: '',              // business address (pending: no physical location yet)
  state: 'Florida',
  county: 'Broward County',
  country: 'United States',
  email: '',                // public contact / privacy email, e.g. hello@yourdomain.com
  phone: '',                // optional
  website: '',              // e.g. https://heraveleventstudio.com
  effectiveDate: '2026-12-09',
}
export type CompanyField = keyof typeof company

/**
 * Company details shown across the website.
 *
 * ⚠ PLACEHOLDERS: every field marked `placeholder: true` must be replaced
 * with real business information before launch. Edit only this file and the
 * whole site updates. The site shows a visible "placeholder" marker next to
 * any value still flagged here.
 */

export interface CompanyField {
  value: string;
  placeholder: boolean;
}

export const company = {
  name: 'Jetstream Express',
  shortName: 'Jetstream Express',
  tagline: 'Every shipment, accounted for.',

  contact: {
    email: { value: 'info@jetstreamexpress.com', placeholder: false },
    phone: { value: '+44 113 320 7332', placeholder: false },
    address: { value: '115 Crown Street, London, United Kingdom', placeholder: false },
    hours: { value: '[Support hours: replace before launch]', placeholder: true },
  } satisfies Record<string, CompanyField>,

  legal: {
    registeredName: { value: 'JETSTREAM EXPRESS SHIPPING SERVICES', placeholder: false },
    registrationNumber: { value: '87734883', placeholder: false },
  } satisfies Record<string, CompanyField>,
} as const;

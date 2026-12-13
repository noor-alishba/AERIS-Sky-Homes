// ---------------------------------------------------------------------------
// AERIS site configuration — values that must be supplied before launch.
// Set them in a .env file (see .env.example). Nothing here is real contact data.
// ---------------------------------------------------------------------------
export const config = {
  /** POST endpoint that receives enquiry JSON (Formspree, a serverless function, CRM webhook…). */
  enquiryEndpoint: import.meta.env.VITE_ENQUIRY_ENDPOINT || '',
  /** POST endpoint for the footer newsletter sign-up ({ email }). */
  newsletterEndpoint: import.meta.env.VITE_NEWSLETTER_ENDPOINT || '',
  /** Public sales contact details. Left empty until the real details are supplied. */
  salesEmail: import.meta.env.VITE_SALES_EMAIL || '',
  salesPhone: import.meta.env.VITE_SALES_PHONE || '',
  salesAddress: import.meta.env.VITE_SALES_ADDRESS || '',
}
export const isConfigured = (k) => !!config[k]

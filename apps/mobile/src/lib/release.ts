// Build-time switches for store builds (set in eas.json). The web demo leaves them off.
// RELEASE turns off everything that is only a demonstration: on-screen sign-in codes, the editable server URL,
// the operator's monetization switchboard, simulated purchases and simulated astrologers.
export const RELEASE = process.env.EXPO_PUBLIC_RELEASE === '1';
/** Your Tara Bolo API, e.g. https://api.tarabolo.com (required for release builds).
 *  'same-origin' (the website build) means the server that serves the page. */
const rawApi = process.env.EXPO_PUBLIC_API_URL ?? '';
export const RELEASE_API_URL = rawApi === 'same-origin'
  ? ((globalThis as { location?: { origin: string } }).location?.origin ?? '')
  : rawApi;
/** 'live' once App Store / Play Billing (or Stripe / Razorpay on web) is connected on the server. */
export const BILLING_LIVE = process.env.EXPO_PUBLIC_BILLING === 'live';
/** 'live' once real, verified astrologers are onboarded for paid consultations. */
export const MARKETPLACE_LIVE = process.env.EXPO_PUBLIC_MARKETPLACE === 'live';
export const PURCHASES_ENABLED = !RELEASE || BILLING_LIVE;
export const EXPERTS_ENABLED = !RELEASE || MARKETPLACE_LIVE;

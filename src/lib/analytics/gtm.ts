/**
 * Google Tag Manager — dataLayer helper.
 *
 * GTM itself is loaded via a `beforeInteractive` script in the root layout
 * (`src/app/[lang]/layout.tsx`) built by `gtmBootstrapScript`, which checks the
 * `ga_consent` cookie in the browser (see `src/lib/analytics/consent.ts`).
 * `trackEvent` only pushes events; it never touches the script tag, so it's
 * safe to import from any client component regardless of whether GTM ended up
 * loading for this visitor.
 */

declare global {
  interface Window {
    dataLayer: Record<string, unknown>[]
  }
}

export const GTM_ID = process.env.NEXT_PUBLIC_GTM_ID

/**
 * The inline GTM loader. It checks the consent cookie in the browser, so the
 * server never reads cookies and pages stay cacheable: only an explicit
 * "denied" skips GTM (tracking is on by default, see AnalyticsConsentBanner).
 */
export function gtmBootstrapScript(gtmId: string, consentCookie: string): string {
  const id = JSON.stringify(gtmId)
  const denied = JSON.stringify(`${consentCookie}=denied`)
  return `(function(w,d,s,l,i){if(('; '+d.cookie+';').indexOf('; '+${denied}+';')>-1)return;w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer',${id});`
}

/**
 * Push a custom event to the GTM dataLayer. A no-op on the server and when
 * GTM never loaded (declined consent, missing env var) — `window.dataLayer`
 * just accumulates unread entries with no network effect in that case.
 */
export function trackEvent(event: string, params: Record<string, unknown> = {}) {
  if (typeof window === 'undefined') return
  window.dataLayer = window.dataLayer || []
  window.dataLayer.push({ event, ...params })
}

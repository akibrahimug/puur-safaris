/**
 * Country-banner hint. The proxy decides (geo + saved choice + Accept-Language)
 * which locale to suggest and writes it to this cookie; <SiteBanners> reads it
 * in the browser. It is a cookie, not a request header, so pages stay static
 * and are served from the CDN cache: a header read with `headers()` would make
 * every page render per request.
 *
 * Value: the locale to suggest, e.g. "en". No cookie = no banner.
 */
export const LOCALE_HINT_COOKIE = 'puur_locale_hint'

/** Read a cookie in the browser. Returns undefined on the server. */
export function readCookie(name: string): string | undefined {
  if (typeof document === 'undefined') return undefined
  const prefix = `${name}=`
  const hit = document.cookie.split('; ').find((part) => part.startsWith(prefix))
  return hit ? decodeURIComponent(hit.slice(prefix.length)) : undefined
}

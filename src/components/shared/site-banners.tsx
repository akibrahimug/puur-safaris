'use client'

import { useEffect, useState } from 'react'
import { hasLocale } from '@/i18n/config'
import { GA_CONSENT_COOKIE } from '@/lib/analytics/consent'
import { LOCALE_HINT_COOKIE, readCookie } from '@/lib/locale-hint'
import { CountryBanner } from './country-banner'
import { AnalyticsConsentBanner } from './analytics-consent-banner'

interface Decision {
  consent: boolean
  countryTarget: string | null
}

/**
 * Decides in the browser which top-of-page banners to show, from cookies:
 *   - the consent notice when no `ga_consent` choice is saved yet
 *   - the country banner when the proxy left a `puur_locale_hint` for another
 *     locale (see src/lib/locale-hint.ts)
 *
 * This runs on the client, not in the (site) layout, so the layout reads no
 * cookies or headers and every page can be served statically from the CDN.
 * The banners therefore appear right after hydration, not in the first HTML.
 */
export function SiteBanners({ locale }: { locale: string }) {
  const [decision, setDecision] = useState<Decision | null>(null)

  useEffect(() => {
    const target = readCookie(LOCALE_HINT_COOKIE) ?? ''
    // Reading cookies is a browser-only external source, so it has to happen
    // after mount; the server render can't know them.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDecision({
      consent: !readCookie(GA_CONSENT_COOKIE),
      countryTarget: hasLocale(target) && target !== locale ? target : null,
    })
  }, [locale])

  if (!decision) return null
  return (
    <>
      {decision.countryTarget && (
        <CountryBanner currentLocale={locale} targetLocale={decision.countryTarget} pushDown={decision.consent} />
      )}
      {decision.consent && <AnalyticsConsentBanner locale={locale} />}
    </>
  )
}

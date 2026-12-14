// DEV-ROUTE(route-map): temporary, until it's decided which page the route
// map replaces. Puts the page in the header nav with a "dev" tag.
// `grep -rn "DEV-ROUTE" src e2e` lists every spot to undo then: delete this
// file, its test and the marked lines; a marked comment says if more is needed.
import { localePath } from '@/i18n/routes'
import type { Locale } from '@/i18n/config'

const LABEL: Record<Locale, string> = { nl: 'Routekaart', en: 'Route map' }

/** The route map's header link. `dev` tells the header to tag it. */
export function routeMapDevLink(locale: Locale) {
  return { label: LABEL[locale], href: localePath(locale, 'routeMap'), dev: true as const }
}

/**
 * A small amber "dev" tag after the link text. The space before it keeps the
 * link's accessible name "Route map dev", not "Route mapdev".
 */
export function DevTag() {
  return (
    <>
      {' '}
      <span className="ml-1.5 inline-block rounded-full bg-amber-400 px-1.5 py-0.5 align-middle text-[10px] font-semibold leading-none text-stone-900">
        dev
      </span>
    </>
  )
}

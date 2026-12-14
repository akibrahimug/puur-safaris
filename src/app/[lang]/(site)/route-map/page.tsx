import type { Metadata } from 'next'
import { hasLocale, type Locale } from '@/i18n/config'
import { getDictionary } from '@/i18n/dictionaries'
import { localePath } from '@/i18n/routes'
import { getMapPlaces, getRouteMapPage, getRouteMapTrips, getSiteSettings } from '@/lib/data'
import { autoSeo, buildMetadata } from '@/lib/seo'
import { difficultyLabel, formatPrice } from '@/lib/utils'
import { ANIMAL_KEYS, type AnimalKey } from '@/lib/route-map/animals'
import type { MapLabelKey } from '@/lib/route-map/geo'
import { defaultTripSlug, routePlaceKeys, toPlaceViews, toTripViews } from '@/lib/route-map/view'
import { RouteMapExplorer } from '@/components/route-map/route-map-explorer'

interface Props {
  params: Promise<{ lang: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params
  const locale = hasLocale(lang) ? (lang as Locale) : 'nl'
  const [settings, page] = await Promise.all([getSiteSettings(locale), getRouteMapPage(locale)])
  const heroTitle = [page?.heroTitle, page?.heroTitleAccent].filter(Boolean).join(' ')
  return buildMetadata(
    {
      ...autoSeo({ title: heroTitle || undefined, subtitle: page?.heroIntro }, page?.seo),
      canonical: localePath(locale, 'routeMap'),
      locale,
      alternates: { nl: localePath('nl', 'routeMap'), en: localePath('en', 'routeMap') },
      // DEV-ROUTE(route-map): kept out of search until the route map replaces
      // the page it is meant for. Then drop noIndex and add it to the sitemap.
      noIndex: true,
    },
    settings,
  )
}

export default async function RouteMapPage({ params }: Props) {
  const { lang } = await params
  const locale = hasLocale(lang) ? (lang as Locale) : 'nl'

  const [dict, settings, page, trips, mapPlaces] = await Promise.all([
    getDictionary(locale),
    getSiteSettings(locale),
    getRouteMapPage(locale),
    getRouteMapTrips(locale),
    getMapPlaces(locale),
  ])

  const routeMapDict = dict.routeMap as {
    tripsNavLabel: string
    mapAriaLabel: string
    dayLabel: string
    daysLabel: string
    animals: Record<AnimalKey, string>
    mapLabels: Record<MapLabelKey, string>
  }

  const places = toPlaceViews(mapPlaces)
  const tripViews = toTripViews(trips, places, {
    dayLabels: { day: routeMapDict.dayLabel, days: routeMapDict.daysLabel },
    difficultyLabel: (difficulty) => difficultyLabel(difficulty, locale, dict.categories),
    formatPrice: (price) => formatPrice(price, locale),
    priceLabels: {
      from: settings?.cardLabels?.priceFromLabel,
      perPerson: settings?.cardLabels?.pricePerPerson,
      perGroup: settings?.cardLabels?.pricePerGroup,
    },
    tripHref: (slug) => localePath(locale, 'safariDetail', slug),
  })

  // Every animal key gets a label, even if the dictionary misses one.
  const animalLabels = Object.fromEntries(
    ANIMAL_KEYS.map((key) => [key, routeMapDict.animals?.[key] ?? key]),
  ) as Record<AnimalKey, string>

  return (
    <RouteMapExplorer
      trips={tripViews}
      places={places}
      routePlaceKeys={routePlaceKeys(tripViews)}
      defaultSlug={defaultTripSlug(tripViews) ?? ''}
      animalLabels={animalLabels}
      mapLabels={routeMapDict.mapLabels}
      copy={{
        heroTitle: page?.heroTitle,
        heroTitleAccent: page?.heroTitleAccent,
        heroIntro: page?.heroIntro,
        legendOvernight: page?.legendOvernightLabel,
        legendEnRoute: page?.legendEnRouteLabel,
        legendRoute: page?.legendRouteLabel,
        legendOtherTrip: page?.legendOtherTripLabel,
        basesLabel: page?.basesLabel,
        tripLinkLabel: page?.tripLinkLabel,
        wildlifeHeading: page?.wildlifeHeading,
        animalFilterHeading: page?.animalFilterHeading,
        footnote: page?.footnote,
        tripsNavLabel: routeMapDict.tripsNavLabel,
        mapAriaLabel: routeMapDict.mapAriaLabel,
      }}
    />
  )
}

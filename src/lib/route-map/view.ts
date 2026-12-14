/**
 * Server-side view models for the route map: CMS trips + map places in,
 * plain serialisable props for the client explorer out. Everything the map
 * uses for logic (keys, slugs, enums) is stega-cleaned here, so draft-mode
 * visual editing can't break place matching.
 */

import { stegaClean } from '@sanity/client/stega'
import type { MapPlace, RouteMapTrip } from '@/lib/types'
import { isAnimalKey, type AnimalKey, type BigAnimalKey } from './animals'
import { availableAnimals, buildRoute, countBases, formatDayRange } from './build'

export type LabelSide = 'r' | 'l' | 't' | 'b'

export interface PlaceView {
  key: string
  name: string
  shortName: string
  lng: number
  lat: number
  labelSide: LabelSide
  placeType: string
  about: string
  wildlife: AnimalKey[]
}

export interface StopView {
  placeKey: string
  /** Index into the trip's `groups`. */
  group: number
  enRoute: boolean
  dayLabel: string
  /** The CMS day titles of this visit, joined. */
  activity: string
}

export interface GroupView {
  placeKey: string
  number: number
  enRoute: boolean
  /** Indexes into the trip's `stops`. */
  stops: number[]
}

export interface TripView {
  slug: string
  title: string
  duration: string
  difficulty: string
  /** "From €7,200": picker buttons. */
  priceShort: string
  /** "From €7,200 per person": trip header. */
  priceFull: string
  href: string
  daysCount: number
  basesCount: number
  stops: StopView[]
  groups: GroupView[]
  animals: BigAnimalKey[]
}

const LABEL_SIDES: readonly LabelSide[] = ['r', 'l', 't', 'b']

export function toPlaceViews(places: readonly MapPlace[]): Record<string, PlaceView> {
  const views: Record<string, PlaceView> = {}
  for (const raw of places) {
    const place = stegaClean(raw)
    const { lat, lng } = place.coordinates ?? {}
    if (!place.key || typeof lat !== 'number' || typeof lng !== 'number') continue
    const side = place.labelSide && LABEL_SIDES.includes(place.labelSide) ? place.labelSide : 'r'
    views[place.key] = {
      key: place.key,
      name: place.name ?? place.key,
      shortName: place.shortName || place.name || place.key,
      lng,
      lat,
      labelSide: side,
      placeType: place.placeType ?? '',
      about: place.about ?? '',
      wildlife: (place.wildlife ?? []).filter(isAnimalKey),
    }
  }
  return views
}

export interface TripViewOptions {
  dayLabels: { day: string; days: string }
  difficultyLabel: (difficulty: string) => string
  formatPrice: (price: number) => string
  priceLabels: { from?: string; perPerson?: string; perGroup?: string }
  tripHref: (slug: string) => string
}

/** Trip views in CMS order; trips without a single mapped stop are left out. */
export function toTripViews(
  trips: readonly RouteMapTrip[],
  places: Readonly<Record<string, PlaceView>>,
  options: TripViewOptions,
): TripView[] {
  const known = new Set(Object.keys(places))
  const views: TripView[] = []

  for (const raw of trips) {
    const trip = stegaClean(raw)
    if (!trip.slug) continue
    const route = buildRoute(trip.itinerary, known)
    if (route.stops.length === 0) continue

    const priceShort = [options.priceLabels.from, options.formatPrice(trip.price)].filter(Boolean).join(' ')
    const unit = trip.priceType === 'per_group' ? options.priceLabels.perGroup : options.priceLabels.perPerson

    views.push({
      slug: trip.slug,
      title: trip.title,
      duration: trip.duration ?? '',
      difficulty: trip.difficulty ? options.difficultyLabel(trip.difficulty) : '',
      priceShort,
      priceFull: [priceShort, unit].filter(Boolean).join(' '),
      href: options.tripHref(trip.slug),
      daysCount: trip.daysCount ?? Math.max(...route.stops.flatMap((s) => s.days)),
      basesCount: countBases(route),
      stops: route.stops.map((stop) => ({
        placeKey: stop.placeKey,
        group: stop.group,
        enRoute: stop.enRoute,
        dayLabel: formatDayRange(stop.days, options.dayLabels),
        activity: stop.titles.join(' · '),
      })),
      groups: route.groups.map((g) => ({ ...g })),
      animals: availableAnimals(route, (key) => places[key]?.wildlife ?? []),
    })
  }

  return views
}

/** The trip shown when the URL names none: the longest one (last wins a tie). */
export function defaultTripSlug(trips: readonly TripView[]): string | null {
  let best: TripView | null = null
  for (const trip of trips) {
    if (!best || trip.daysCount >= best.daysCount) best = trip
  }
  return best?.slug ?? null
}

/** Every place used by any trip; the client greys out the ones not on the selected trip. */
export function routePlaceKeys(trips: readonly TripView[]): string[] {
  return [...new Set(trips.flatMap((t) => t.groups.map((g) => g.placeKey)))]
}

/**
 * Pure route logic for the route map: turns a trip's CMS itinerary into the
 * ordered stops and numbered places the map and day list render, plus the
 * projection and path helpers the SVG uses. No React, no fetching.
 */

import { BIG_ANIMALS, type BigAnimalKey } from './animals'
import { BOUNDS } from './geo'

/** One itinerary day as the route-map query returns it. */
export interface RouteDayInput {
  day: number
  title?: string | null
  /** `mapPlace->key`: where the night is spent. */
  placeKey?: string | null
  /** `mapVia[]->key`: places visited on the way that day, in order. */
  viaKeys?: (string | null)[] | null
}

/** A visit in route order: one or more consecutive days at one place. */
export interface RouteStop {
  placeKey: string
  days: number[]
  titles: string[]
  enRoute: boolean
  /** Index into `groups`. */
  group: number
}

/** A place on the route, numbered by first appearance. */
export interface RouteGroup {
  placeKey: string
  number: number
  /** True when every visit to this place is on the way (no overnight). */
  enRoute: boolean
  /** Indexes into `stops`. */
  stops: number[]
}

export interface TripRoute {
  stops: RouteStop[]
  groups: RouteGroup[]
}

/**
 * Build the stop sequence for a trip. Per day, "on the way" places come
 * first, then the overnight place; consecutive nights (day n, n+1) at the
 * same place merge into one stop. Keys not in `knownPlaces` are skipped, so
 * a day without a (published) map place simply doesn't appear on the map.
 */
export function buildRoute(
  itinerary: readonly RouteDayInput[] | null | undefined,
  knownPlaces: ReadonlySet<string>,
): TripRoute {
  const days = [...(itinerary ?? [])]
    .filter((d) => typeof d.day === 'number')
    .sort((a, b) => a.day - b.day)

  const raw: Omit<RouteStop, 'group'>[] = []
  for (const d of days) {
    const title = d.title?.trim() ?? ''
    const overnight = d.placeKey && knownPlaces.has(d.placeKey) ? d.placeKey : null

    for (const via of d.viaKeys ?? []) {
      if (!via || !knownPlaces.has(via) || via === overnight) continue
      if (raw.at(-1)?.placeKey === via) continue // already there; not a new stop
      raw.push({ placeKey: via, days: [d.day], titles: title ? [title] : [], enRoute: true })
    }

    if (!overnight) continue
    const last = raw.at(-1)
    if (last && !last.enRoute && last.placeKey === overnight && last.days.at(-1) === d.day - 1) {
      last.days.push(d.day)
      if (title) last.titles.push(title)
    } else {
      raw.push({ placeKey: overnight, days: [d.day], titles: title ? [title] : [], enRoute: false })
    }
  }

  const groups: RouteGroup[] = []
  const groupByPlace = new Map<string, number>()
  const stops = raw.map((stop, index): RouteStop => {
    let group = groupByPlace.get(stop.placeKey)
    if (group === undefined) {
      group = groups.length
      groupByPlace.set(stop.placeKey, group)
      groups.push({ placeKey: stop.placeKey, number: group + 1, enRoute: true, stops: [] })
    }
    groups[group].stops.push(index)
    if (!stop.enRoute) groups[group].enRoute = false
    return { ...stop, group }
  })

  return { stops, groups }
}

/** "Day 4" or "Days 2–3", from the dictionary templates. */
export function formatDayRange(
  days: readonly number[],
  labels: { day: string; days: string },
): string {
  if (days.length === 0) return ''
  const first = days[0]
  const last = days[days.length - 1]
  if (days.length === 1 || first === last) return labels.day.replace('{n}', String(first))
  return labels.days.replace('{from}', String(first)).replace('{to}', String(last))
}

/** Number of places where the trip spends at least one night. */
export function countBases(route: TripRoute): number {
  return route.groups.filter((g) => !g.enRoute).length
}

/** Filterable animals seen somewhere on this route, in `BIG_ANIMALS` order. */
export function availableAnimals(
  route: TripRoute,
  wildlifeOf: (placeKey: string) => readonly string[],
): BigAnimalKey[] {
  return BIG_ANIMALS.filter((animal) => route.groups.some((g) => wildlifeOf(g.placeKey).includes(animal)))
}

/** Places on any route that are not on `route` ("visited on another trip"). */
export function otherTripPlaceKeys(route: TripRoute, allRouteKeys: Iterable<string>): string[] {
  const own = new Set(route.groups.map((g) => g.placeKey))
  return [...new Set(allRouteKeys)].filter((key) => !own.has(key))
}

export interface Projection {
  x: (lng: number) => number
  y: (lat: number) => number
  /** Pixels per degree. */
  k: number
}

/** Fit `BOUNDS` into a width × height box (10px margin each side), centred. */
export function fitProjection(
  width: number,
  height: number,
  bounds: { w: number; e: number; n: number; s: number } = BOUNDS,
): Projection {
  const spanX = bounds.e - bounds.w
  const spanY = bounds.n - bounds.s
  const k = Math.min((width - 20) / spanX, (height - 20) / spanY)
  const ox = (width - k * spanX) / 2
  const oy = (height - k * spanY) / 2
  return {
    x: (lng) => ox + (lng - bounds.w) * k,
    y: (lat) => oy + (bounds.n - lat) * k,
    k,
  }
}

/** Gently curved path through the points: one quadratic segment per leg, bowed 12% sideways. */
export function routePath(points: readonly (readonly [number, number])[]): string {
  if (points.length === 0) return ''
  let d = `M${points[0][0].toFixed(1)},${points[0][1].toFixed(1)}`
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1]
    const [bx, by] = points[i]
    const mx = (ax + bx) / 2
    const my = (ay + by) / 2
    const dx = bx - ax
    const dy = by - ay
    d += ` Q${(mx - dy * 0.12).toFixed(1)},${(my + dx * 0.12).toFixed(1)} ${bx.toFixed(1)},${by.toFixed(1)}`
  }
  return d
}

/**
 * Where the tooltip goes inside the map figure, which clips it: centred above
 * the marker, else below it; when a long tooltip fits neither, beside the
 * marker (right, then left); on a map too small for that, kept inside the
 * figure even if it covers the marker.
 */
export function placeTooltip(
  marker: readonly [number, number],
  tip: { w: number; h: number },
  fig: { w: number; h: number },
): { left: number; top: number } {
  const [x, y] = marker
  const gap = 22
  const edge = 8
  const centred = Math.max(edge, Math.min(fig.w - tip.w - edge, x - tip.w / 2))

  const above = y - tip.h - gap
  if (above >= edge) return { left: centred, top: above }
  const below = y + gap
  if (below + tip.h <= fig.h - edge) return { left: centred, top: below }

  const top = Math.max(edge, Math.min(fig.h - tip.h - edge, y - tip.h / 2))
  if (x + gap + tip.w <= fig.w - edge) return { left: x + gap, top }
  if (x - gap - tip.w >= edge) return { left: x - gap - tip.w, top }
  return { left: centred, top }
}

/** "1.0,2.0 3.0,4.0" for SVG polygon/polyline `points`. */
export function polygonPoints(
  coords: readonly (readonly [number, number])[],
  projection: Pick<Projection, 'x' | 'y'>,
): string {
  return coords.map(([lng, lat]) => `${projection.x(lng).toFixed(1)},${projection.y(lat).toFixed(1)}`).join(' ')
}

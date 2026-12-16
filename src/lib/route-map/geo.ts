/**
 * Static base-map geography for the route map: a simplified Uganda outline,
 * the big lakes, the Nile, park areas and label anchors. All coordinates are
 * [longitude, latitude]. This is drawing data, not content, so it lives in
 * code; the places a trip visits come from the CMS (`mapPlace`).
 */

export type LngLat = readonly [number, number]

/** Map frame: the projection fits this box into the figure. */
export const BOUNDS = { w: 28.7, e: 35.4, n: 4.5, s: -1.9 } as const

export const UGANDA: readonly LngLat[] = [
  [31.866, -1.027], [30.77, -1.015], [30.419, -1.135], [29.822, -1.443], [29.579, -1.341],
  [29.588, -0.587], [29.82, -0.205], [29.876, 0.597], [30.086, 1.062], [30.469, 1.584],
  [30.853, 1.849], [31.174, 2.204], [30.773, 2.34], [30.834, 3.509], [31.246, 3.782],
  [31.881, 3.559], [32.686, 3.792], [33.39, 3.79], [34.005, 4.25], [34.479, 3.556],
  [34.596, 3.054], [35.036, 1.906], [34.672, 1.177], [34.18, 0.515], [33.894, 0.11],
  [33.904, -0.95],
]

export const LAKE_VICTORIA: readonly LngLat[] = [
  [31.75, -0.3], [32.1, -0.05], [32.42, 0.0], [32.55, 0.2], [32.9, 0.18], [33.2, 0.38],
  [33.5, 0.25], [33.95, 0.15], [34.1, -0.1], [34.6, -0.3], [34.2, -0.45], [33.95, -1.0],
  [33.9, -1.6], [33.6, -2.1], [33.1, -2.5], [32.4, -2.6], [31.75, -2.3], [31.8, -1.3],
  [31.7, -0.8],
]

export const LAKE_ALBERT: readonly LngLat[] = [
  [30.25, 1.05], [30.5, 1.15], [30.9, 1.6], [31.25, 1.95], [31.45, 2.28], [31.32, 2.36],
  [30.95, 2.05], [30.55, 1.68], [30.3, 1.32],
]

export const LAKE_EDWARD: readonly LngLat[] = [
  [29.45, -0.65], [29.72, -0.58], [29.9, -0.28], [29.86, -0.06], [29.62, -0.1], [29.42, -0.35],
]

export const LAKE_KYOGA: readonly LngLat[] = [
  [32.3, 1.58], [32.7, 1.45], [33.1, 1.48], [33.55, 1.38], [33.95, 1.52], [33.6, 1.7],
  [33.1, 1.72], [32.65, 1.7],
]

export const LAKES: readonly (readonly LngLat[])[] = [LAKE_VICTORIA, LAKE_ALBERT, LAKE_EDWARD, LAKE_KYOGA]

/** Lake George, drawn as a small ellipse: centre and radii in degrees. */
export const LAKE_GEORGE = { at: [30.2, 0] as LngLat, rx: 0.11, ry: 0.08 }

/** The Kazinga Channel between Lakes Edward and George. */
export const KAZINGA: readonly LngLat[] = [[29.86, -0.13], [30.12, -0.02]]

export const NILE: readonly LngLat[] = [
  [33.2, 0.43], [33.1, 0.9], [32.95, 1.42], [32.4, 1.62], [32.28, 2.0], [32.2, 2.25],
  [31.9, 2.25], [31.69, 2.28], [31.42, 2.27], [31.46, 2.4], [31.55, 2.8], [31.75, 3.2],
  [31.95, 3.55], [32.05, 3.65],
]

/** Park areas as ellipses: [lng, lat, rx, ry] with radii in degrees. */
export const PARKS: readonly (readonly [number, number, number, number])[] = [
  [31.8, 2.2, 0.5, 0.3],
  [29.95, -0.25, 0.25, 0.4],
  [33.75, 3.85, 0.32, 0.18],
  [29.72, -1.0, 0.1, 0.12],
  [30.4, 0.45, 0.08, 0.17],
  [30.95, -0.62, 0.12, 0.09],
  [29.65, -1.36, 0.06, 0.05],
]

export type MapLabelKey =
  | 'drCongo'
  | 'southSudan'
  | 'kenya'
  | 'tanzania'
  | 'rwanda'
  | 'lakeVictoria'
  | 'lakeAlbert'
  | 'lakeKyoga'
  | 'equator'

/**
 * Neighbour-country and lake labels. `tone` picks the colour pair (see the
 * CSS module); `wideOnly` labels are dropped on narrow maps.
 */
export const MAP_LABELS: readonly {
  key: Exclude<MapLabelKey, 'equator'>
  at: LngLat
  anchor: 'start' | 'middle' | 'end'
  tone: 'country' | 'victoria' | 'albert' | 'kyoga'
  wideOnly?: boolean
}[] = [
  { key: 'drCongo', at: [30.55, 2.75], anchor: 'end', tone: 'country' },
  { key: 'southSudan', at: [32.2, 4.2], anchor: 'middle', tone: 'country' },
  { key: 'kenya', at: [35.25, 0.75], anchor: 'end', tone: 'country' },
  { key: 'tanzania', at: [31.0, -1.55], anchor: 'middle', tone: 'country' },
  { key: 'rwanda', at: [30.3, -1.72], anchor: 'start', tone: 'country' },
  { key: 'lakeVictoria', at: [33.0, -0.85], anchor: 'middle', tone: 'victoria' },
  { key: 'lakeAlbert', at: [30.55, 1.95], anchor: 'end', tone: 'albert', wideOnly: true },
  { key: 'lakeKyoga', at: [33.25, 1.92], anchor: 'middle', tone: 'kyoga', wideOnly: true },
]

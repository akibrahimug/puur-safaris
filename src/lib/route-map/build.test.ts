import { describe, it, expect } from 'vitest'
import {
  buildRoute,
  formatDayRange,
  countBases,
  availableAnimals,
  otherTripPlaceKeys,
  fitProjection,
  routePath,
  polygonPoints,
  placeTooltip,
  type RouteDayInput,
} from './build'

const KNOWN = new Set([
  'entebbe', 'kampala', 'jinja', 'sipi', 'moroto', 'kidepo', 'ziwa', 'murchison', 'kibale',
  'qenp', 'ishasha', 'bwindi', 'mutanda', 'mgahinga', 'bunyonyi', 'mburo',
])

// CMS itineraries (EN titles) with the map places the seed script assigns.
const NORTHWEST_12: RouteDayInput[] = [
  { day: 1, title: 'Arrival Entebbe', placeKey: 'entebbe' },
  { day: 2, title: "Ziwa Rhino's & Murchison Falls", placeKey: 'murchison', viaKeys: ['ziwa'] },
  { day: 3, title: 'Game drive & boat cruise', placeKey: 'murchison' },
  { day: 4, title: 'Travel to Kibale Forest', placeKey: 'kibale' },
  { day: 5, title: 'Chimpanzee trekking & Bigodi', placeKey: 'kibale' },
  { day: 6, title: 'Queen Elizabeth National Park', placeKey: 'qenp' },
  { day: 7, title: 'Game drive & Kazinga channel', placeKey: 'qenp' },
  { day: 8, title: 'Ishasha & Bwindi', placeKey: 'bwindi', viaKeys: ['ishasha'] },
  { day: 9, title: 'Gorilla trekking', placeKey: 'bwindi' },
  { day: 10, title: 'Travel to Lake Mburo', placeKey: 'mburo' },
  { day: 11, title: 'Walking safari & boat cruise', placeKey: 'mburo' },
  { day: 12, title: 'Return trip to Entebbe', placeKey: 'entebbe' },
]

const NORTH_WEST_SOUTH_14: RouteDayInput[] = [
  { day: 1, placeKey: 'entebbe' },
  { day: 2, placeKey: 'murchison', viaKeys: ['ziwa'] },
  { day: 3, placeKey: 'murchison' },
  { day: 4, placeKey: 'kibale' },
  { day: 5, placeKey: 'kibale' },
  { day: 6, placeKey: 'qenp' },
  { day: 7, placeKey: 'qenp' },
  { day: 8, placeKey: 'ishasha' },
  { day: 9, placeKey: 'bwindi' },
  { day: 10, placeKey: 'bwindi' },
  { day: 11, placeKey: 'mutanda' },
  { day: 12, placeKey: 'bunyonyi', viaKeys: ['mgahinga'] },
  { day: 13, placeKey: 'mburo' },
  { day: 14, placeKey: 'entebbe' },
]

const DEEP_22: RouteDayInput[] = [
  'kampala', 'jinja', 'jinja', 'sipi', 'sipi', 'moroto', 'moroto', 'kidepo', 'kidepo', 'murchison',
  'murchison', 'kibale', 'kibale', 'qenp', 'qenp', 'ishasha', 'bwindi', 'bwindi', 'bunyonyi', 'mburo',
  'mburo', 'entebbe',
].map((placeKey, i) => ({ day: i + 1, placeKey }))

const summary = (days: RouteDayInput[]) =>
  buildRoute(days, KNOWN).stops.map((s) => `${s.placeKey}${s.enRoute ? '*' : ''}:${s.days.join(',')}`)

describe('buildRoute', () => {
  it('reproduces the artifact stop list for the 12-day northwest trip', () => {
    expect(summary(NORTHWEST_12)).toEqual([
      'entebbe:1', 'ziwa*:2', 'murchison:2,3', 'kibale:4,5', 'qenp:6,7',
      'ishasha*:8', 'bwindi:8,9', 'mburo:10,11', 'entebbe:12',
    ])
  })

  it('reproduces the artifact stop list for the 14-day trip', () => {
    expect(summary(NORTH_WEST_SOUTH_14)).toEqual([
      'entebbe:1', 'ziwa*:2', 'murchison:2,3', 'kibale:4,5', 'qenp:6,7', 'ishasha:8',
      'bwindi:9,10', 'mutanda:11', 'mgahinga*:12', 'bunyonyi:12', 'mburo:13', 'entebbe:14',
    ])
  })

  it('reproduces the artifact stop list for the 22-day trip', () => {
    expect(summary(DEEP_22)).toEqual([
      'kampala:1', 'jinja:2,3', 'sipi:4,5', 'moroto:6,7', 'kidepo:8,9', 'murchison:10,11',
      'kibale:12,13', 'qenp:14,15', 'ishasha:16', 'bwindi:17,18', 'bunyonyi:19', 'mburo:20,21',
      'entebbe:22',
    ])
  })

  it('keeps the day titles of merged days in order', () => {
    const { stops } = buildRoute(NORTHWEST_12, KNOWN)
    expect(stops[2].titles).toEqual(["Ziwa Rhino's & Murchison Falls", 'Game drive & boat cruise'])
    expect(stops[1].titles).toEqual(["Ziwa Rhino's & Murchison Falls"])
  })

  it('numbers places by first appearance and reuses the number for a return visit', () => {
    const { stops, groups } = buildRoute(NORTHWEST_12, KNOWN)
    expect(groups.map((g) => `${g.number}:${g.placeKey}`)).toEqual([
      '1:entebbe', '2:ziwa', '3:murchison', '4:kibale', '5:qenp', '6:ishasha', '7:bwindi', '8:mburo',
    ])
    expect(stops[0].group).toBe(0)
    expect(stops.at(-1)?.group).toBe(0)
    expect(groups[0].stops).toEqual([0, stops.length - 1])
  })

  it('marks a place en route only when it is never an overnight stop', () => {
    const northwest = buildRoute(NORTHWEST_12, KNOWN)
    const ishashaNorthwest = northwest.groups.find((g) => g.placeKey === 'ishasha')
    expect(ishashaNorthwest?.enRoute).toBe(true)

    const mixed = buildRoute(
      [
        { day: 1, placeKey: 'murchison', viaKeys: ['ishasha'] },
        { day: 2, placeKey: 'ishasha' },
      ],
      KNOWN,
    )
    expect(mixed.groups.find((g) => g.placeKey === 'ishasha')?.enRoute).toBe(false)
  })

  it('skips missing and unknown places', () => {
    const route = buildRoute(
      [
        { day: 1, placeKey: 'entebbe' },
        { day: 2, placeKey: null, viaKeys: [null, 'atlantis'] },
        { day: 3, placeKey: 'atlantis' },
        { day: 4, placeKey: 'entebbe' },
      ],
      KNOWN,
    )
    // Days 2 and 3 add nothing. Days 1 and 4 stay separate visits so the list never
    // claims "Days 1–4" at Entebbe; they share one numbered place.
    expect(route.stops.map((s) => `${s.placeKey}:${s.days.join(',')}`)).toEqual(['entebbe:1', 'entebbe:4'])
    expect(route.groups).toHaveLength(1)
  })

  it('ignores a via place that is the overnight place or the stop just before', () => {
    const route = buildRoute(
      [
        { day: 1, placeKey: 'kampala' },
        { day: 2, placeKey: 'murchison', viaKeys: ['kampala', 'ziwa', 'murchison'] },
      ],
      KNOWN,
    )
    expect(route.stops.map((s) => `${s.placeKey}${s.enRoute ? '*' : ''}`)).toEqual([
      'kampala', 'ziwa*', 'murchison',
    ])
  })

  it('sorts days before building and tolerates an empty itinerary', () => {
    const route = buildRoute(
      [
        { day: 2, placeKey: 'jinja' },
        { day: 1, placeKey: 'kampala' },
      ],
      KNOWN,
    )
    expect(route.stops.map((s) => s.placeKey)).toEqual(['kampala', 'jinja'])
    expect(buildRoute(undefined, KNOWN)).toEqual({ stops: [], groups: [] })
  })
})

describe('formatDayRange', () => {
  const en = { day: 'Day {n}', days: 'Days {from}–{to}' }
  it('formats single days and ranges from the dictionary templates', () => {
    expect(formatDayRange([4], en)).toBe('Day 4')
    expect(formatDayRange([2, 3], en)).toBe('Days 2–3')
    expect(formatDayRange([3, 4, 5, 6, 7, 8], { day: 'Dag {n}', days: 'Dagen {from}–{to}' })).toBe('Dagen 3–8')
    expect(formatDayRange([], en)).toBe('')
  })
})

describe('countBases', () => {
  it('counts places with at least one night', () => {
    expect(countBases(buildRoute(NORTHWEST_12, KNOWN))).toBe(6)
    expect(countBases(buildRoute(NORTH_WEST_SOUTH_14, KNOWN))).toBe(9)
    expect(countBases(buildRoute(DEEP_22, KNOWN))).toBe(13)
  })
})

describe('availableAnimals', () => {
  it('returns filterable animals on the route in display order, ignoring minor species', () => {
    const wildlife: Record<string, string[]> = {
      entebbe: ['shoebill', 'fisheagle', 'birds'],
      ziwa: ['rhino', 'birds'],
      murchison: ['elephant', 'giraffe', 'lion', 'hippo', 'croc'],
    }
    const route = buildRoute(NORTHWEST_12.slice(0, 3), KNOWN)
    expect(availableAnimals(route, (key) => wildlife[key] ?? [])).toEqual([
      'rhino', 'lion', 'elephant', 'giraffe', 'hippo', 'shoebill',
    ])
  })
})

describe('otherTripPlaceKeys', () => {
  it('lists places used by other trips but not this one, once each', () => {
    const route = buildRoute(NORTHWEST_12, KNOWN)
    expect(otherTripPlaceKeys(route, ['entebbe', 'jinja', 'sipi', 'jinja', 'bwindi'])).toEqual(['jinja', 'sipi'])
  })
})

describe('fitProjection', () => {
  const bounds = { w: 0, e: 10, n: 10, s: 0 }
  it('fits the bounds inside the box with a 10px margin and centres the slack', () => {
    const p = fitProjection(220, 120, bounds)
    expect(p.k).toBe(10) // limited by height: (120 - 20) / 10
    expect(p.x(0)).toBe(60) // (220 - 100) / 2
    expect(p.x(10)).toBe(160)
    expect(p.y(10)).toBe(10) // north edge at the top margin
    expect(p.y(0)).toBe(110)
  })
})

describe('routePath', () => {
  it('draws one quadratic segment per leg, bowed 12% to the side', () => {
    expect(routePath([[0, 0], [10, 0]])).toBe('M0.0,0.0 Q5.0,1.2 10.0,0.0')
    expect(routePath([[0, 0], [0, 10]])).toBe('M0.0,0.0 Q-1.2,5.0 0.0,10.0')
    expect(routePath([])).toBe('')
  })
})

describe('polygonPoints', () => {
  it('projects and joins coordinates', () => {
    const p = { x: (lng: number) => lng * 2, y: (lat: number) => -lat }
    expect(polygonPoints([[1, 2], [3.25, 4]], p)).toBe('2.0,-2.0 6.5,-4.0')
  })
})

describe('placeTooltip', () => {
  const fig = { w: 600, h: 600 }
  const tip = { w: 200, h: 100 }

  it('centres the tooltip above the marker when there is room', () => {
    expect(placeTooltip([300, 400], tip, fig)).toEqual({ left: 200, top: 278 })
  })

  it('puts it below the marker near the top edge', () => {
    expect(placeTooltip([300, 50], tip, fig)).toEqual({ left: 200, top: 72 })
  })

  it('goes beside the marker when it fits neither above nor below', () => {
    // Desktop map, a tall tooltip for a marker in the upper half.
    const tall = { w: 300, h: 402 }
    const desktop = { w: 710, h: 624 }
    expect(placeTooltip([100, 226], tall, desktop)).toEqual({ left: 122, top: 25 })
    expect(placeTooltip([395, 226], tall, desktop)).toEqual({ left: 73, top: 25 })
  })

  it('keeps a tall tooltip inside a small map when it fits nowhere else', () => {
    // A phone-sized map: a marker low on the map and a 310px tooltip.
    expect(placeTooltip([100, 284], { w: 300, h: 310 }, { w: 352, h: 352 })).toEqual({ left: 8, top: 34 })
  })

  it('pins a tooltip taller than the map to the top edge', () => {
    expect(placeTooltip([100, 200], { w: 300, h: 400 }, { w: 352, h: 352 }).top).toBe(8)
  })

  it('keeps 8px from the left and right edges', () => {
    expect(placeTooltip([20, 400], tip, fig).left).toBe(8)
    expect(placeTooltip([590, 400], tip, fig).left).toBe(392)
  })
})

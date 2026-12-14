import { describe, it, expect } from 'vitest'
import type { MapPlace, RouteMapTrip } from '@/lib/types'
import { toPlaceViews, toTripViews, defaultTripSlug, routePlaceKeys, type TripViewOptions } from './view'

const place = (key: string, extra: Partial<MapPlace> = {}): MapPlace => ({
  _id: `mapPlace-${key}`,
  key,
  name: key.toUpperCase(),
  coordinates: { lat: 0, lng: 30 },
  ...extra,
})

const OPTIONS: TripViewOptions = {
  dayLabels: { day: 'Day {n}', days: 'Days {from}–{to}' },
  difficultyLabel: (d) => ({ easy: 'Easy', moderate: 'Moderate', challenging: 'Challenging' })[d] ?? d,
  formatPrice: (p) => `€${p.toLocaleString('en-GB')}`,
  priceLabels: { from: 'From', perPerson: 'per person', perGroup: 'per group' },
  tripHref: (slug) => `/en/safaris/${slug}`,
}

describe('toPlaceViews', () => {
  it('keys places, defaults the short name and label side, and drops unknown animals', () => {
    const views = toPlaceViews([
      place('murchison', {
        name: 'Murchison Falls National Park',
        shortName: 'Murchison Falls',
        labelSide: 't',
        wildlife: ['elephant', 'unicorn', 'hippo'],
      }),
      place('jinja', { name: 'Jinja' }),
    ])
    expect(views.murchison.shortName).toBe('Murchison Falls')
    expect(views.murchison.labelSide).toBe('t')
    expect(views.murchison.wildlife).toEqual(['elephant', 'hippo'])
    expect(views.jinja.shortName).toBe('Jinja')
    expect(views.jinja.labelSide).toBe('r')
    expect(views.jinja.wildlife).toEqual([])
  })

  it('skips places without coordinates', () => {
    const views = toPlaceViews([
      { ...place('nowhere'), coordinates: undefined as unknown as MapPlace['coordinates'] },
    ])
    expect(views).toEqual({})
  })
})

describe('toTripViews', () => {
  const places = toPlaceViews([
    place('entebbe', { wildlife: ['shoebill'] }),
    place('ziwa', { wildlife: ['rhino'] }),
    place('murchison', { wildlife: ['elephant', 'giraffe'] }),
  ])
  const trip: RouteMapTrip = {
    _id: 't1',
    title: '3 Days Murchison Falls',
    slug: '3-dagen-murchison-falls',
    duration: '3 days / 2 nights',
    daysCount: 3,
    price: 500,
    priceType: 'per_person',
    difficulty: 'easy',
    itinerary: [
      { day: 1, title: 'Kampala to Murchison via Ziwa', placeKey: 'murchison', viaKeys: ['ziwa'] },
      { day: 2, title: 'Game drive & Nile boat cruise', placeKey: 'murchison' },
      { day: 3, title: 'Return trip to Entebbe', placeKey: 'entebbe' },
    ],
  }

  it('builds labels, stops and animals for the client', () => {
    const [view] = toTripViews([trip], places, OPTIONS)
    expect(view).toMatchObject({
      slug: '3-dagen-murchison-falls',
      difficulty: 'Easy',
      priceShort: 'From €500',
      priceFull: 'From €500 per person',
      href: '/en/safaris/3-dagen-murchison-falls',
      daysCount: 3,
      basesCount: 2,
      animals: ['rhino', 'elephant', 'giraffe', 'shoebill'],
    })
    expect(view.stops).toEqual([
      { placeKey: 'ziwa', group: 0, enRoute: true, dayLabel: 'Day 1', activity: 'Kampala to Murchison via Ziwa' },
      {
        placeKey: 'murchison',
        group: 1,
        enRoute: false,
        dayLabel: 'Days 1–2',
        activity: 'Kampala to Murchison via Ziwa · Game drive & Nile boat cruise',
      },
      { placeKey: 'entebbe', group: 2, enRoute: false, dayLabel: 'Day 3', activity: 'Return trip to Entebbe' },
    ])
  })

  it('uses the per-group label for group prices', () => {
    const [view] = toTripViews([{ ...trip, priceType: 'per_group' }], places, OPTIONS)
    expect(view.priceFull).toBe('From €500 per group')
  })

  it('leaves out trips with no mapped stops', () => {
    const unmapped = { ...trip, slug: 'unmapped', itinerary: [{ day: 1, title: 'Somewhere', placeKey: null }] }
    expect(toTripViews([unmapped], places, OPTIONS)).toEqual([])
  })

  it('picks the longest trip as the default and lists every place used', () => {
    const views = toTripViews(
      [trip, { ...trip, slug: 'long', daysCount: 22 }, { ...trip, slug: 'short', daysCount: 2 }],
      places,
      OPTIONS,
    )
    expect(defaultTripSlug(views)).toBe('long')
    expect(defaultTripSlug([])).toBeNull()
    expect(routePlaceKeys(views).sort()).toEqual(['entebbe', 'murchison', 'ziwa'])
  })
})

import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { MapPlace, RouteMapTrip } from '@/lib/types'
import { ANIMAL_KEYS, type AnimalKey } from '@/lib/route-map/animals'
import type { MapLabelKey } from '@/lib/route-map/geo'
import { defaultTripSlug, routePlaceKeys, toPlaceViews, toTripViews } from '@/lib/route-map/view'
import { RouteMapExplorer, type RouteMapCopy } from './route-map-explorer'
import styles from './route-map.module.css'

// Fixtures ---------------------------------------------------------------------

function place(key: string, name: string, lng: number, lat: number, wildlife: string[], extra: Partial<MapPlace> = {}): MapPlace {
  return { _id: `mapPlace-${key}-en`, key, name, coordinates: { lng, lat }, wildlife, placeType: 'National park', ...extra }
}

const PLACES = toPlaceViews([
  place('entebbe', 'Entebbe', 32.46, 0.05, ['birds'], { placeType: 'Lakeside town' }),
  place('ziwa', 'Ziwa Rhino Sanctuary', 32.07, 1.52, ['rhino', 'birds'], { shortName: 'Ziwa' }),
  place('murchison', 'Murchison Falls National Park', 31.75, 2.22, ['elephant', 'giraffe', 'lion'], {
    about: 'Where the Nile forces its way through a narrow gorge.',
  }),
  place('kibale', 'Kibale Forest', 30.4, 0.48, ['chimp'], { placeType: 'Rainforest' }),
])

const TRIPS: RouteMapTrip[] = [
  {
    _id: 'a',
    title: '3 days Murchison',
    slug: 'three-days',
    duration: '3 days',
    daysCount: 3,
    price: 900,
    difficulty: 'easy',
    itinerary: [
      { day: 1, title: 'To Murchison via Ziwa', placeKey: 'murchison', viaKeys: ['ziwa'] },
      { day: 2, title: 'Game drive', placeKey: 'murchison' },
      { day: 3, title: 'Back to Entebbe', placeKey: 'entebbe' },
    ],
  },
  {
    _id: 'b',
    title: '5 days chimps',
    slug: 'five-days',
    duration: '5 days',
    daysCount: 5,
    price: 1500,
    difficulty: 'moderate',
    itinerary: [
      { day: 1, title: 'Arrival', placeKey: 'entebbe' },
      { day: 2, title: 'To Kibale', placeKey: 'kibale' },
      { day: 3, title: 'Chimp trekking', placeKey: 'kibale' },
      { day: 4, title: 'To Murchison', placeKey: 'murchison' },
      { day: 5, title: 'Return', placeKey: 'entebbe' },
    ],
  },
]

const TRIP_VIEWS = toTripViews(TRIPS, PLACES, {
  dayLabels: { day: 'Day {n}', days: 'Days {from}–{to}' },
  difficultyLabel: (d) => d,
  formatPrice: (p) => `€${p}`,
  priceLabels: { from: 'From', perPerson: 'per person' },
  tripHref: (slug) => `/en/safaris/${slug}`,
})

const COPY: RouteMapCopy = {
  heroTitle: 'Discover Uganda',
  heroTitleAccent: 'route by route',
  legendEnRoute: 'Visited on the way',
  basesLabel: 'bases',
  tripLinkLabel: 'Full trip details',
  wildlifeHeading: 'Wildlife you may see',
  animalFilterHeading: 'Find an animal on this trip',
  tripsNavLabel: 'Trips',
  mapAriaLabel: 'Map of Uganda',
}

const ANIMAL_LABELS = Object.fromEntries(
  ANIMAL_KEYS.map((key) => [key, key[0].toUpperCase() + key.slice(1)]),
) as Record<AnimalKey, string>

const MAP_LABELS: Record<MapLabelKey, string> = {
  drCongo: 'DR Congo',
  southSudan: 'South Sudan',
  kenya: 'Kenya',
  tanzania: 'Tanzania',
  rwanda: 'Rwanda',
  lakeVictoria: 'Lake Victoria',
  lakeAlbert: 'Lake Albert',
  lakeKyoga: 'Lake Kyoga',
  equator: 'Equator',
}

function renderExplorer(trips = TRIP_VIEWS) {
  return render(
    <RouteMapExplorer
      trips={trips}
      places={PLACES}
      routePlaceKeys={routePlaceKeys(trips)}
      defaultSlug={defaultTripSlug(trips) ?? ''}
      copy={COPY}
      animalLabels={ANIMAL_LABELS}
      mapLabels={MAP_LABELS}
    />,
  )
}

const tripButton = (name: RegExp) =>
  within(screen.getByRole('navigation', { name: 'Trips' })).getByRole('button', { name })

const dayRows = () => within(screen.getByRole('list')).getAllByRole('button')

// jsdom has no layout: the map measures its figure through ResizeObserver,
// so report a fixed size or no markers (and no tooltip) are drawn.
class ResizeObserverStub {
  constructor(private readonly callback: ResizeObserverCallback) {}
  observe() {
    this.callback([], this as unknown as ResizeObserver)
  }
  unobserve() {}
  disconnect() {}
}

beforeAll(() => {
  vi.stubGlobal('ResizeObserver', ResizeObserverStub)
  Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get: () => 640 })
  Object.defineProperty(HTMLElement.prototype, 'clientHeight', { configurable: true, get: () => 640 })
})

afterAll(() => {
  vi.unstubAllGlobals()
  // Drop the overrides so the inherited Element getters apply again.
  Reflect.deleteProperty(HTMLElement.prototype, 'clientWidth')
  Reflect.deleteProperty(HTMLElement.prototype, 'clientHeight')
})

beforeEach(() => {
  window.history.replaceState(null, '', '/en/route-map')
})

// Tests ------------------------------------------------------------------------

describe('RouteMapExplorer', () => {
  it('shows the longest trip when the URL names none', () => {
    renderExplorer()

    expect(tripButton(/5 days chimps/)).toHaveAttribute('aria-pressed', 'true')
    expect(tripButton(/3 days Murchison/)).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByRole('heading', { level: 2, name: '5 days chimps' })).toBeInTheDocument()
    expect(screen.getByText('3 bases')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Full trip details' })).toHaveAttribute('href', '/en/safaris/five-days')
    expect(dayRows()).toHaveLength(4)
  })

  it('opens the trip named in the URL hash', () => {
    window.history.replaceState(null, '', '/en/route-map#three-days')
    renderExplorer()

    expect(screen.getByRole('heading', { level: 2, name: '3 days Murchison' })).toBeInTheDocument()
    expect(tripButton(/3 days Murchison/)).toHaveAttribute('aria-pressed', 'true')
  })

  it('selecting a trip updates the hash, heading and day list', async () => {
    const user = userEvent.setup()
    renderExplorer()

    await user.click(tripButton(/3 days Murchison/))

    expect(window.location.hash).toBe('#three-days')
    expect(tripButton(/3 days Murchison/)).toHaveAttribute('aria-pressed', 'true')
    expect(tripButton(/5 days chimps/)).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByRole('heading', { level: 2, name: '3 days Murchison' })).toBeInTheDocument()

    const rows = dayRows()
    expect(rows.map((row) => row.textContent)).toEqual([
      expect.stringContaining('Ziwa Rhino Sanctuary'),
      expect.stringContaining('Murchison Falls National Park'),
      expect.stringContaining('Entebbe'),
    ])
    // Ziwa is visited on the way; Murchison holds days 1–2.
    expect(rows[0]).toHaveClass(styles.er)
    expect(rows[1]).toHaveTextContent('Days 1–2')
  })

  it('focusing a day shows its place in the map tooltip', () => {
    renderExplorer()
    const tooltip = screen.getByTestId('route-map-tooltip')
    expect(tooltip).not.toBeVisible()

    const kibale = dayRows().find((row) => row.textContent?.includes('Kibale Forest'))
    expect(kibale).toBeDefined()
    act(() => kibale!.focus())

    expect(tooltip).toBeVisible()
    expect(within(tooltip).getByRole('heading', { name: 'Kibale Forest' })).toBeInTheDocument()
    expect(tooltip).toHaveTextContent('Days 2–3')
    expect(tooltip).toHaveTextContent('Chimp')
    expect(kibale).toHaveClass(styles.on)
  })

  it('the animal filter dims days where the animal is not found', async () => {
    const user = userEvent.setup()
    renderExplorer()

    const chimp = screen.getByRole('button', { name: 'Chimp' })
    await user.click(chimp)

    expect(chimp).toHaveAttribute('aria-pressed', 'true')
    const dimmed = dayRows().map((row) => row.classList.contains(styles.dim))
    // Entebbe, Kibale, Murchison, Entebbe: chimps only at Kibale.
    expect(dimmed).toEqual([true, false, true, true])

    await user.click(chimp)
    expect(chimp).toHaveAttribute('aria-pressed', 'false')
    expect(dayRows().some((row) => row.classList.contains(styles.dim))).toBe(false)
  })

  it('offers only animals found on the selected trip', () => {
    renderExplorer()
    const filter = screen.getByText('Find an animal on this trip').parentElement!
    const names = within(filter).getAllByRole('button').map((b) => b.textContent)
    // In the filter's fixed order; birds are not a filter animal.
    expect(names).toEqual(['Chimp', 'Lion', 'Elephant', 'Giraffe'])
  })

  it('renders only the hero when no trip has a mapped stop', () => {
    renderExplorer([])
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Discover Uganda')
    expect(screen.queryByRole('navigation', { name: 'Trips' })).not.toBeInTheDocument()
    expect(screen.queryByRole('heading', { level: 2 })).not.toBeInTheDocument()
  })
})

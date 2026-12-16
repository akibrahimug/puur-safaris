'use client'

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import Link from 'next/link'
import clsx from 'clsx'
import { useReducedMotion } from 'framer-motion'
import type { AnimalKey, BigAnimalKey } from '@/lib/route-map/animals'
import type { MapLabelKey } from '@/lib/route-map/geo'
import type { PlaceView, TripView } from '@/lib/route-map/view'
import { AnimalIcon } from './animal-icons'
import { RouteMapCanvas } from './route-map-canvas'
import styles from './route-map.module.css'

export interface RouteMapCopy {
  heroTitle?: string
  heroTitleAccent?: string
  heroIntro?: string
  legendOvernight?: string
  legendEnRoute?: string
  legendRoute?: string
  legendOtherTrip?: string
  basesLabel?: string
  tripLinkLabel?: string
  wildlifeHeading?: string
  animalFilterHeading?: string
  footnote?: string
  tripsNavLabel: string
  mapAriaLabel: string
}

interface RouteMapExplorerProps {
  trips: TripView[]
  places: Record<string, PlaceView>
  /** Every place used by any trip. */
  routePlaceKeys: string[]
  /** Trip shown when the URL hash names none. */
  defaultSlug: string
  copy: RouteMapCopy
  animalLabels: Record<AnimalKey, string>
  mapLabels: Record<MapLabelKey, string>
}

// ─── URL hash as an external store ───────────────────────────────────────────
// The selected trip lives in `#<trip-slug>` so a route can be linked to. The
// hash is replaced (not pushed) on selection, which fires no `hashchange`, so
// local listeners are notified directly.

const hashListeners = new Set<() => void>()

function subscribeHash(listener: () => void) {
  hashListeners.add(listener)
  window.addEventListener('hashchange', listener)
  return () => {
    hashListeners.delete(listener)
    window.removeEventListener('hashchange', listener)
  }
}

const readHash = () => decodeURIComponent(window.location.hash.slice(1))
const readServerHash = () => ''

function replaceHash(value: string) {
  try {
    window.history.replaceState(null, '', `#${encodeURIComponent(value)}`)
  } catch {
    // replaceState can throw in sandboxed frames; selection still works via state
  }
  hashListeners.forEach((listener) => listener())
}

interface UiState {
  slug: string
  pin: number | null
  hover: number | null
  animal: BigAnimalKey | null
}

export function RouteMapExplorer({
  trips,
  places,
  routePlaceKeys,
  defaultSlug,
  copy,
  animalLabels,
  mapLabels,
}: RouteMapExplorerProps) {
  const reduceMotion = useReducedMotion()
  const navRef = useRef<HTMLElement>(null)
  const figRef = useRef<HTMLDivElement>(null)

  const hash = useSyncExternalStore(subscribeHash, readHash, readServerHash)
  const trip =
    trips.find((t) => t.slug === hash) ?? trips.find((t) => t.slug === defaultSlug) ?? trips[0]

  // Pin, hover and the animal filter belong to one trip: switching trips
  // starts them fresh (derived reset, no effect needed).
  const [ui, setUi] = useState<UiState>({ slug: trip?.slug ?? '', pin: null, hover: null, animal: null })
  const current: UiState =
    trip && ui.slug === trip.slug ? ui : { slug: trip?.slug ?? '', pin: null, hover: null, animal: null }
  const update = (patch: Partial<UiState>) =>
    setUi((prev) => ({
      ...(trip && prev.slug === trip.slug ? prev : { slug: trip?.slug ?? '', pin: null, hover: null, animal: null }),
      ...patch,
    }))

  // On phones the picker is a swipeable row: keep the selected trip in view.
  useEffect(() => {
    const nav = navRef.current
    const button = nav?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (!nav || !button || nav.scrollWidth <= nav.clientWidth) return
    const inset = parseFloat(getComputedStyle(nav).paddingLeft) || 0
    const left = nav.scrollLeft + button.getBoundingClientRect().left - nav.getBoundingClientRect().left - inset
    nav.scrollTo({ left, behavior: reduceMotion ? 'auto' : 'smooth' })
  }, [trip?.slug, reduceMotion])

  const hero = (
    <section className={styles.hero}>
      <div className={styles.wrap}>
        <h1 className={clsx(styles.display, styles.heroTitle)}>
          {copy.heroTitle}
          {copy.heroTitleAccent && <span>{copy.heroTitleAccent}</span>}
        </h1>
        {copy.heroIntro && <p className={styles.heroIntro}>{copy.heroIntro}</p>}
        {trips.length > 0 && (
          <nav ref={navRef} className={styles.trips} aria-label={copy.tripsNavLabel}>
            {trips.map((t) => (
              <button
                key={t.slug}
                type="button"
                className={styles.tripBtn}
                aria-pressed={t.slug === trip?.slug}
                onClick={() => replaceHash(t.slug)}
              >
                <b>{t.title}</b>
                <span>{[t.difficulty, t.priceShort].filter(Boolean).join(' · ')}</span>
              </button>
            ))}
          </nav>
        )}
      </div>
    </section>
  )

  if (!trip) return <div className={styles.root}>{hero}</div>

  const active = current.hover ?? current.pin
  const animal = current.animal
  const isDimmed = (group: number) =>
    animal !== null && !(places[trip.groups[group]?.placeKey]?.wildlife.includes(animal) ?? false)
  const ownKeys = new Set(trip.groups.map((g) => g.placeKey))
  const otherPlaceKeys = routePlaceKeys.filter((key) => !ownKeys.has(key))

  const togglePin = (group: number) => {
    const next = current.pin === group ? null : group
    update({ pin: next })
    return next
  }

  return (
    <div className={styles.root}>
      {hero}

      <div className={clsx(styles.wrap, styles.grid)}>
        <div className={styles.col}>
          <RouteMapCanvas
            figRef={figRef}
            trip={trip}
            places={places}
            otherPlaceKeys={otherPlaceKeys}
            active={active}
            animal={animal}
            isDimmed={isDimmed}
            onHover={(group) => update({ hover: group })}
            onLeave={() => update({ hover: null })}
            onPin={(group) => togglePin(group)}
            onBackgroundClick={() => update({ pin: null, hover: null })}
            ariaLabel={copy.mapAriaLabel}
            mapLabels={mapLabels}
            enRouteLabel={copy.legendEnRoute ?? ''}
            wildlifeHeading={copy.wildlifeHeading ?? ''}
            animalLabels={animalLabels}
          />

          <div className={styles.legend}>
            <span>
              <i className={styles.l1} />
              {copy.legendOvernight}
            </span>
            <span>
              <i className={styles.l2} />
              {copy.legendEnRoute}
            </span>
            <span>
              <i className={styles.l3} />
              {copy.legendRoute}
            </span>
            <span>
              <i className={styles.l4} />
              {copy.legendOtherTrip}
            </span>
          </div>

          {trip.animals.length > 0 && (
            <div className={styles.fbar}>
              <p className={styles.fbarTitle}>{copy.animalFilterHeading}</p>
              <div className={styles.fbarGrid}>
                {trip.animals.map((key) => (
                  <button
                    key={key}
                    type="button"
                    className={styles.animalBtn}
                    aria-pressed={animal === key}
                    onClick={() => update({ animal: animal === key ? null : key })}
                  >
                    <AnimalIcon animal={key} />
                    <span>{animalLabels[key]}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <aside className={styles.aside}>
          <div className={styles.head}>
            <h2 className={clsx(styles.display, styles.tripTitle)}>{trip.title}</h2>
            <p className={styles.meta}>
              {[
                trip.duration,
                trip.difficulty,
                trip.priceFull,
                copy.basesLabel ? `${trip.basesCount} ${copy.basesLabel}` : '',
              ]
                .filter(Boolean)
                .map((item) => (
                  <span key={item}>{item}</span>
                ))}
            </p>
            {copy.tripLinkLabel && (
              <Link href={trip.href} className={styles.tripLink}>
                {copy.tripLinkLabel}
              </Link>
            )}
          </div>

          <ol className={styles.stops} onMouseLeave={() => update({ hover: null })}>
            {trip.stops.map((stop, i) => {
              const group = trip.groups[stop.group]
              const place = places[stop.placeKey]
              return (
                <li key={`${stop.placeKey}-${i}`}>
                  <button
                    type="button"
                    data-group={stop.group}
                    className={clsx(
                      styles.row,
                      stop.enRoute && styles.er,
                      active === stop.group && styles.on,
                      isDimmed(stop.group) && styles.dim,
                    )}
                    onMouseEnter={() => update({ hover: stop.group })}
                    onFocus={() => update({ hover: stop.group })}
                    onClick={() => {
                      const pinned = togglePin(stop.group)
                      if (pinned !== null && window.innerWidth <= 820) {
                        figRef.current?.scrollIntoView({
                          behavior: reduceMotion ? 'auto' : 'smooth',
                          block: 'start',
                        })
                      }
                    }}
                  >
                    <span className={styles.dy}>{stop.dayLabel}</span>
                    <span className={styles.tx}>
                      <b>
                        <i className={styles.bd}>{group?.number}</i>
                        {place?.name}
                      </b>
                      {stop.activity && <span>{stop.activity}</span>}
                    </span>
                  </button>
                </li>
              )
            })}
          </ol>
        </aside>
      </div>

      {copy.footnote && (
        <div className={clsx(styles.wrap, styles.note)}>
          <p>{copy.footnote}</p>
        </div>
      )}
    </div>
  )
}

'use client'

import { useId, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import clsx from 'clsx'
import { fitProjection, placeTooltip, polygonPoints, routePath } from '@/lib/route-map/build'
import { KAZINGA, LAKE_GEORGE, LAKES, MAP_LABELS, NILE, PARKS, UGANDA, type MapLabelKey } from '@/lib/route-map/geo'
import type { AnimalKey } from '@/lib/route-map/animals'
import type { PlaceView, TripView } from '@/lib/route-map/view'
import { AnimalIcon } from './animal-icons'
import styles from './route-map.module.css'

interface RouteMapCanvasProps {
  figRef: RefObject<HTMLDivElement | null>
  trip: TripView
  places: Readonly<Record<string, PlaceView>>
  /** Places on other trips, drawn as small grey dots. */
  otherPlaceKeys: readonly string[]
  /** Group whose marker is highlighted and whose tooltip shows. */
  active: number | null
  animal: AnimalKey | null
  isDimmed: (group: number) => boolean
  onHover: (group: number) => void
  onLeave: () => void
  onPin: (group: number) => void
  onBackgroundClick: () => void
  ariaLabel: string
  mapLabels: Readonly<Record<MapLabelKey, string>>
  enRouteLabel: string
  wildlifeHeading: string
  animalLabels: Readonly<Record<AnimalKey, string>>
}

const LABEL_TONES = {
  country: { className: styles.countryLabel },
  albert: { className: styles.albertLabel, italic: true },
  victoria: { fill: '#ffffff', stroke: '#6aaed2', italic: true },
  kyoga: { fill: '#1f5e80', stroke: '#a8d6ba', italic: true },
} as const

const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1)

export function RouteMapCanvas({
  figRef,
  trip,
  places,
  otherPlaceKeys,
  active,
  animal,
  isDimmed,
  onHover,
  onLeave,
  onPin,
  onBackgroundClick,
  ariaLabel,
  mapLabels,
  enRouteLabel,
  wildlifeHeading,
  animalLabels,
}: RouteMapCanvasProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const reduceMotion = useReducedMotion()
  const tipRef = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState<{ w: number; h: number } | null>(null)

  // The map is drawn in pixels (markers and text keep their size while the
  // country scales), so it needs the figure's measured box.
  useLayoutEffect(() => {
    const el = figRef.current
    if (!el) return
    const observer = new ResizeObserver(() => {
      const w = el.clientWidth
      const h = el.clientHeight
      setSize((prev) => (prev && prev.w === w && prev.h === h ? prev : { w, h }))
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [figRef])

  const view = useMemo(() => {
    if (!size || !size.w || !size.h) return null
    const p = fitProjection(size.w, size.h)
    const at = (key: string): [number, number] | null => {
      const place = places[key]
      return place ? [p.x(place.lng), p.y(place.lat)] : null
    }
    const markers = trip.groups.map((g) => at(g.placeKey))
    const routePoints = trip.stops.map((s) => at(s.placeKey)).filter((pt): pt is [number, number] => pt !== null)
    return {
      p,
      wide: size.w >= 520,
      uganda: polygonPoints(UGANDA, p),
      lakes: LAKES.map((lake) => polygonPoints(lake, p)),
      kazinga: polygonPoints(KAZINGA, p),
      nile: polygonPoints(NILE, p),
      markers,
      route: routePath(routePoints),
      others: otherPlaceKeys.map(at).filter((pt): pt is [number, number] => pt !== null),
    }
  }, [size, places, trip, otherPlaceKeys])

  // Place the tooltip by the active marker, inside the figure. Runs after
  // every render: the content changes the tooltip's size. On phones the CSS
  // shows it as a card under the map instead, and ignores left/top.
  useLayoutEffect(() => {
    const tip = tipRef.current
    if (!tip || active === null || !view || !size) return
    const pos = view.markers[active]
    if (!pos) return
    const { left, top } = placeTooltip(pos, { w: tip.offsetWidth, h: tip.offsetHeight }, size)
    tip.style.left = `${left}px`
    tip.style.top = `${top}px`
  })

  const group = active !== null ? trip.groups[active] : undefined
  const activePlace = group ? places[group.placeKey] : undefined
  const showTip = Boolean(view && group && activePlace && view.markers[active ?? -1])

  // En-route markers first so overnight markers sit on top.
  const order = trip.groups.map((_, i) => i).sort((a, b) => Number(trip.groups[b].enRoute) - Number(trip.groups[a].enRoute))

  return (
    <div className={styles.figWrap}>
      <div className={styles.fig} ref={figRef}>
        <svg role="img" aria-label={ariaLabel} onClick={onBackgroundClick}>
          {view && size && (
            <>
              <defs>
                <linearGradient id={`${uid}-land`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#c3e2ce" />
                  <stop offset="1" stopColor="#8cc5a2" />
                </linearGradient>
                <linearGradient id={`${uid}-water`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#9dd0e8" />
                  <stop offset="1" stopColor="#6aaed2" />
                </linearGradient>
                <pattern id={`${uid}-dots`} width="9" height="9" patternUnits="userSpaceOnUse">
                  <circle cx="2" cy="2" r="1" fill="#2a7d58" opacity=".22" />
                </pattern>
              </defs>

              <rect width={size.w} height={size.h} className={styles.canvas} />
              <polygon points={view.uganda} transform="translate(4,7)" fill="#0a1f12" opacity=".12" />
              <polygon points={view.uganda} fill={`url(#${uid}-land)`} />
              <polygon
                points={view.uganda}
                fill={`url(#${uid}-dots)`}
                stroke="#ffffff"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              {PARKS.map(([lng, lat, rx, ry]) => (
                <ellipse
                  key={`${lng},${lat}`}
                  cx={view.p.x(lng)}
                  cy={view.p.y(lat)}
                  rx={rx * view.p.k}
                  ry={ry * view.p.k}
                  fill="#2a7d58"
                  opacity=".22"
                />
              ))}
              {view.lakes.map((points, i) => (
                <polygon
                  key={i}
                  points={points}
                  fill={`url(#${uid}-water)`}
                  stroke="#ffffff"
                  strokeWidth="1"
                  strokeLinejoin="round"
                />
              ))}
              <ellipse
                cx={view.p.x(LAKE_GEORGE.at[0])}
                cy={view.p.y(LAKE_GEORGE.at[1])}
                rx={LAKE_GEORGE.rx * view.p.k}
                ry={LAKE_GEORGE.ry * view.p.k}
                fill={`url(#${uid}-water)`}
              />
              <polyline points={view.kazinga} fill="none" stroke="#6aaed2" strokeWidth="2.5" />
              <polyline
                points={view.nile}
                fill="none"
                stroke="#6aaed2"
                strokeWidth="2.4"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              <line
                x1="0"
                x2={size.w}
                y1={view.p.y(0)}
                y2={view.p.y(0)}
                className={styles.equatorLine}
                strokeOpacity=".3"
                strokeDasharray="2 5"
              />
              <text
                x={size.w - 10}
                y={view.p.y(0) - 6}
                textAnchor="end"
                fontSize="12"
                className={styles.equatorText}
                fillOpacity=".6"
                stroke="none"
                fontStyle="italic"
              >
                {mapLabels.equator}
              </text>

              {MAP_LABELS.filter((label) => view.wide || !label.wideOnly).map((label) => {
                const tone = LABEL_TONES[label.tone]
                return (
                  <text
                    key={label.key}
                    x={view.p.x(label.at[0])}
                    y={view.p.y(label.at[1])}
                    textAnchor={label.anchor}
                    fontSize={view.wide ? 14 : 12}
                    className={'className' in tone ? tone.className : undefined}
                    fill={'fill' in tone ? tone.fill : undefined}
                    stroke={'stroke' in tone ? tone.stroke : undefined}
                    strokeWidth="3"
                    fontStyle={'italic' in tone && tone.italic ? 'italic' : undefined}
                  >
                    {mapLabels[label.key]}
                  </text>
                )
              })}

              {view.others.map(([x, y], i) => (
                <circle
                  key={i}
                  cx={x}
                  cy={y}
                  r="3.5"
                  fill="#0a1f12"
                  fillOpacity=".45"
                  stroke="#ffffff"
                  strokeWidth="1"
                />
              ))}

              <path
                d={view.route}
                fill="none"
                stroke="#ffffff"
                strokeOpacity=".9"
                strokeWidth="7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <motion.path
                key={trip.slug}
                d={view.route}
                fill="none"
                stroke="#0a1f12"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={reduceMotion ? false : { pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 1.8, ease: 'easeInOut' }}
              />

              {view.wide &&
                order.map((i) => {
                  const g = trip.groups[i]
                  const place = places[g.placeKey]
                  const pos = view.markers[i]
                  if (!place || !pos) return null
                  const [x, y] = pos
                  const r = g.enRoute ? 9 : 13
                  const [lx, ly, anchor] = {
                    r: [x + r + 6, y + 5, 'start'],
                    l: [x - r - 6, y + 5, 'end'],
                    t: [x, y - r - 8, 'middle'],
                    b: [x, y + r + 17, 'middle'],
                  }[place.labelSide] as [number, number, 'start' | 'middle' | 'end']
                  return (
                    <text
                      key={`label-${g.placeKey}`}
                      x={lx}
                      y={ly}
                      textAnchor={anchor}
                      fontSize="14"
                      fontWeight="600"
                      fill="#0a1f12"
                      stroke="#ffffff"
                      strokeWidth="4"
                    >
                      {place.shortName}
                    </text>
                  )
                })}

              {order.map((i) => {
                const g = trip.groups[i]
                const pos = view.markers[i]
                if (!pos) return null
                const [x, y] = pos
                return (
                  <g
                    key={`marker-${g.placeKey}`}
                    data-group={i}
                    className={clsx(styles.mk, active === i && styles.on, isDimmed(i) && styles.dim)}
                    transform={`translate(${x.toFixed(1)},${y.toFixed(1)})`}
                    onPointerEnter={() => onHover(i)}
                    onPointerLeave={onLeave}
                    onClick={(event) => {
                      event.stopPropagation()
                      onPin(i)
                    }}
                  >
                    <g className={styles.in}>
                      {g.enRoute ? (
                        <>
                          <circle r={view.wide ? 9 : 7} fill="#ffffff" stroke="#2a7d58" strokeWidth="2.5" />
                          <text
                            y="3.5"
                            textAnchor="middle"
                            fontSize={view.wide ? 10 : 9}
                            fontWeight="700"
                            fill="#0a1f12"
                            stroke="none"
                          >
                            {g.number}
                          </text>
                        </>
                      ) : (
                        <>
                          <circle r={view.wide ? 13 : 10} fill="#2a7d58" stroke="#ffffff" strokeWidth="2.5" />
                          <text
                            y="4.5"
                            textAnchor="middle"
                            fontSize={view.wide ? 13 : 11}
                            fontWeight="700"
                            fill="#fff"
                            stroke="none"
                          >
                            {g.number}
                          </text>
                        </>
                      )}
                    </g>
                  </g>
                )
              })}
            </>
          )}
        </svg>
      </div>

      <div ref={tipRef} className={styles.tip} hidden={!showTip} data-testid="route-map-tooltip">
        {showTip && group && activePlace && (
          <>
            <h3>{activePlace.name}</h3>
            <div className={styles.tipType}>
              {[activePlace.placeType, group.enRoute && enRouteLabel ? lowerFirst(enRouteLabel) : '']
                .filter(Boolean)
                .join(' · ')}
            </div>
            {group.stops.map((stopIndex) => {
              const stop = trip.stops[stopIndex]
              return (
                <div key={stopIndex} className={styles.tipVisit}>
                  <b>{stop.dayLabel}</b>
                  {stop.activity ? ` · ${stop.activity}` : ''}
                </div>
              )
            })}
            {activePlace.about && <p className={styles.tipAbout}>{activePlace.about}</p>}
            {activePlace.wildlife.length > 0 && (
              <>
                {wildlifeHeading && <div className={styles.tipWildlife}>{wildlifeHeading}</div>}
                <div className={styles.chips}>
                  {activePlace.wildlife.map((key) => (
                    <span key={key} className={key === animal ? styles.hit : undefined}>
                      <AnimalIcon animal={key} />
                      {animalLabels[key]}
                    </span>
                  ))}
                </div>
              </>
            )}
          </>
        )}
      </div>
    </div>
  )
}

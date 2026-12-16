/**
 * One-off migration for the route-map page (/nl/routekaart, /en/route-map).
 *
 * What it adds, in NL and EN:
 *  - 19 `mapPlace` docs, published, IDs `mapPlace-<key>` (nl) and
 *    `mapPlace-<key>-en` (en), each pair linked by a `translation.metadata`
 *    doc. Coordinates, label sides, wildlife and the EN copy of 16 places come
 *    from the "Uganda Safari Routes" artifact the page is modelled on; Gulu,
 *    Kasese and the Rwenzori Mountains are new. The NL copy is a first draft
 *    for the client to review in Studio (Kaartlocaties).
 *  - The `routeMapPage` singleton (`routeMapPage` / `routeMapPage-en`) with the
 *    page copy, linked the same way.
 *  - On every trip doc, published and draft, for each itinerary day:
 *      `mapPlace`  where the night is spent, derived from the day's free-text
 *                  `location` (LOCATION_TO_PLACE; any "… Hut (…)" is the
 *                  Rwenzori Mountains);
 *      `mapVia`    places visited on the way that day (VIA_BY_SLUG).
 *    References point at the same-language place. Drafts are patched so that
 *    publishing one later doesn't drop the links; nothing gets published.
 *
 * Idempotent: docs are created with createIfNotExists and trip fields with
 * setIfMissing, so a re-run never overwrites what an editor has changed.
 *
 * Usage:
 *   npx tsx scripts/seed-route-map.ts               # dry run: the plan + every trip's stops
 *   npx tsx scripts/seed-route-map.ts --run         # write
 *   npx tsx scripts/seed-route-map.ts --undo        # dry run of the undo
 *   npx tsx scripts/seed-route-map.ts --undo --run  # remove the fields and docs this script adds
 */

import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { createClient } from '@sanity/client'
import type { AnimalKey } from '../src/lib/route-map/animals'
import { buildRoute, countBases, type RouteDayInput } from '../src/lib/route-map/build'

function loadEnv(file: string) {
  try {
    const raw = readFileSync(join(process.cwd(), file), 'utf8')
    for (const line of raw.split(/\r?\n/)) {
      const m = line.match(/^([A-Z0-9_]+)=(.*)$/)
      if (!m) continue
      let val = m[2]
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) val = val.slice(1, -1)
      if (process.env[m[1]] === undefined) process.env[m[1]] = val
    }
  } catch {}
}
loadEnv('.env.local')
loadEnv('.env')

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET
const token = process.env.SANITY_API_WRITE_TOKEN

if (!projectId || !dataset || !token) {
  console.error('Missing env. Need NEXT_PUBLIC_SANITY_PROJECT_ID, NEXT_PUBLIC_SANITY_DATASET, SANITY_API_WRITE_TOKEN.')
  process.exit(1)
}

// `raw` so drafts are visible: the default `published` perspective hides them.
const client = createClient({ projectId, dataset, token, apiVersion: '2025-02-19', useCdn: false, perspective: 'raw' })

const DRY_RUN = !process.argv.includes('--run')
const UNDO = process.argv.includes('--undo')

type Lang = 'nl' | 'en'
const LANGS: Lang[] = ['nl', 'en']

// ---------------------------------------------------------------------------
// Places
// ---------------------------------------------------------------------------

type PlaceKey =
  | 'kampala'
  | 'entebbe'
  | 'jinja'
  | 'sipi'
  | 'moroto'
  | 'kidepo'
  | 'ziwa'
  | 'murchison'
  | 'kibale'
  | 'qenp'
  | 'ishasha'
  | 'bwindi'
  | 'mutanda'
  | 'mgahinga'
  | 'bunyonyi'
  | 'mburo'
  | 'gulu'
  | 'kasese'
  | 'rwenzori'

interface PlaceCopy {
  name: string
  shortName?: string
  placeType: string
  about: string
}

interface PlaceSeed {
  key: PlaceKey
  /** [lng, lat], as in the artifact. */
  coordinates: [number, number]
  labelSide: 'r' | 'l' | 't' | 'b'
  wildlife: AnimalKey[]
  nl: PlaceCopy
  en: PlaceCopy
}

const PLACES: PlaceSeed[] = [
  {
    key: 'kampala',
    coordinates: [32.58, 0.32],
    labelSide: 'l',
    wildlife: ['marabou', 'birds'],
    en: { name: 'Kampala', placeType: 'Capital city', about: "Uganda's lively capital on the hills just north of Lake Victoria." },
    nl: { name: 'Kampala', placeType: 'Hoofdstad', about: 'De levendige hoofdstad van Oeganda, op de heuvels net ten noorden van het Victoriameer.' },
  },
  {
    key: 'entebbe',
    coordinates: [32.46, 0.05],
    labelSide: 'l',
    wildlife: ['shoebill', 'fisheagle', 'birds'],
    en: { name: 'Entebbe', placeType: 'Lakeside town', about: 'Home of the international airport, on the shore of Lake Victoria.' },
    nl: { name: 'Entebbe', placeType: 'Stadje aan het meer', about: 'Hier ligt de internationale luchthaven, aan de oever van het Victoriameer.' },
  },
  {
    key: 'jinja',
    coordinates: [33.2, 0.44],
    labelSide: 'r',
    wildlife: ['fisheagle', 'otter', 'birds'],
    en: { name: 'Jinja', placeType: 'Source of the Nile', about: "Where the Nile leaves Lake Victoria, and Uganda's adventure-sports hub." },
    nl: { name: 'Jinja', placeType: 'Bron van de Nijl', about: 'Waar de Nijl het Victoriameer verlaat, en hét centrum voor avontuurlijke sporten in Oeganda.' },
  },
  {
    key: 'sipi',
    coordinates: [34.38, 1.33],
    labelSide: 'r',
    wildlife: ['colobus', 'birds'],
    en: { name: 'Sipi Falls', placeType: 'Waterfalls', about: 'A chain of waterfalls on the green slopes of Mount Elgon.' },
    nl: { name: 'Sipi Falls', placeType: 'Watervallen', about: 'Een reeks watervallen op de groene hellingen van Mount Elgon.' },
  },
  {
    key: 'moroto',
    coordinates: [34.65, 2.53],
    labelSide: 'l',
    wildlife: ['birds'],
    en: { name: 'Moroto', placeType: 'Karamoja region', about: 'Main town of Karamoja, below Mount Moroto in the dry northeast.' },
    nl: { name: 'Moroto', placeType: 'Regio Karamoja', about: 'De hoofdplaats van Karamoja, aan de voet van Mount Moroto in het droge noordoosten.' },
  },
  {
    key: 'kidepo',
    coordinates: [33.75, 3.85],
    labelSide: 'r',
    wildlife: ['lion', 'cheetah', 'elephant', 'giraffe', 'buffalo', 'zebra', 'eland', 'ostrich'],
    en: {
      name: 'Kidepo Valley National Park',
      shortName: 'Kidepo Valley',
      placeType: 'National park',
      about: 'Remote, uncrowded savanna on the borders with South Sudan and Kenya.',
    },
    nl: {
      name: 'Kidepo Valley Nationaal Park',
      shortName: 'Kidepo Valley',
      placeType: 'Nationaal park',
      about: 'Afgelegen, rustige savanne op de grens met Zuid-Soedan en Kenia.',
    },
  },
  {
    key: 'ziwa',
    coordinates: [32.07, 1.52],
    labelSide: 'l',
    wildlife: ['rhino', 'birds'],
    en: {
      name: 'Ziwa Rhino Sanctuary',
      shortName: 'Ziwa',
      placeType: 'Rhino sanctuary',
      about: 'The only place in Uganda to see wild rhinos, tracked on foot.',
    },
    nl: {
      name: 'Ziwa Rhino Sanctuary',
      shortName: 'Ziwa',
      placeType: 'Neushoornreservaat',
      about: 'De enige plek in Oeganda waar je wilde neushoorns ziet; je zoekt ze te voet op.',
    },
  },
  {
    key: 'murchison',
    coordinates: [31.75, 2.22],
    labelSide: 't',
    wildlife: ['elephant', 'giraffe', 'lion', 'leopard', 'buffalo', 'hippo', 'croc', 'kob', 'shoebill'],
    en: {
      name: 'Murchison Falls National Park',
      shortName: 'Murchison Falls',
      placeType: 'National park',
      about: "Uganda's largest park, where the Nile forces its way through a narrow gorge.",
    },
    nl: {
      name: 'Murchison Falls Nationaal Park',
      shortName: 'Murchison Falls',
      placeType: 'Nationaal park',
      about: 'Het grootste park van Oeganda, waar de Nijl zich door een smalle kloof perst.',
    },
  },
  {
    key: 'kibale',
    coordinates: [30.4, 0.48],
    labelSide: 'r',
    wildlife: ['chimp', 'colobus', 'birds'],
    en: { name: 'Kibale Forest', placeType: 'Rainforest', about: 'Tropical forest best known for its chimpanzees and other primates.' },
    nl: { name: 'Kibale Forest', placeType: 'Regenwoud', about: 'Tropisch regenwoud, vooral bekend om de chimpansees en andere primaten.' },
  },
  {
    key: 'qenp',
    coordinates: [29.9, -0.19],
    labelSide: 't',
    wildlife: ['elephant', 'lion', 'leopard', 'buffalo', 'hippo', 'croc', 'kob', 'birds'],
    en: {
      name: 'Queen Elizabeth National Park',
      shortName: 'Queen Elizabeth',
      placeType: 'National park',
      about: 'Savanna and crater lakes around the Kazinga Channel, which links Lakes Edward and George.',
    },
    nl: {
      name: 'Queen Elizabeth Nationaal Park',
      shortName: 'Queen Elizabeth',
      placeType: 'Nationaal park',
      about: 'Savanne en kratermeren rond het Kazinga-kanaal, dat het Edwardmeer met het Georgemeer verbindt.',
    },
  },
  {
    key: 'ishasha',
    coordinates: [29.67, -0.6],
    labelSide: 'l',
    wildlife: ['treelion', 'topi', 'kob', 'buffalo', 'elephant'],
    en: {
      name: 'Ishasha',
      placeType: 'Southern Queen Elizabeth',
      about: 'Remote southern sector of Queen Elizabeth, known for lions that rest in fig trees.',
    },
    nl: {
      name: 'Ishasha',
      placeType: 'Zuidelijk Queen Elizabeth',
      about: 'Afgelegen zuidelijk deel van Queen Elizabeth, bekend om de leeuwen die in vijgenbomen rusten.',
    },
  },
  {
    key: 'bwindi',
    coordinates: [29.68, -1.0],
    labelSide: 'l',
    wildlife: ['gorilla', 'colobus', 'birds'],
    en: {
      name: 'Bwindi Impenetrable National Park',
      shortName: 'Bwindi',
      placeType: 'National park',
      about: "Steep montane rainforest, home to about half of the world's mountain gorillas.",
    },
    nl: {
      name: 'Bwindi Impenetrable Nationaal Park',
      shortName: 'Bwindi',
      placeType: 'Nationaal park',
      about: "Steil bergregenwoud, thuis van ongeveer de helft van alle berggorilla's ter wereld.",
    },
  },
  {
    key: 'mutanda',
    coordinates: [29.68, -1.21],
    labelSide: 'l',
    wildlife: ['crane', 'otter', 'birds'],
    en: { name: 'Lake Mutanda', shortName: 'Mutanda', placeType: 'Lake', about: 'A quiet lake with views of the Virunga volcanoes.' },
    nl: { name: 'Lake Mutanda', shortName: 'Mutanda', placeType: 'Meer', about: 'Een rustig meer met uitzicht op de Virunga-vulkanen.' },
  },
  {
    key: 'mgahinga',
    coordinates: [29.65, -1.33],
    labelSide: 'b',
    wildlife: ['golden', 'gorilla'],
    en: {
      name: 'Mgahinga Gorilla National Park',
      shortName: 'Mgahinga',
      placeType: 'National park',
      about: "Uganda's smallest park, on the slopes of the Virunga volcanoes.",
    },
    nl: {
      name: 'Mgahinga Gorilla Nationaal Park',
      shortName: 'Mgahinga',
      placeType: 'Nationaal park',
      about: 'Het kleinste park van Oeganda, op de hellingen van de Virunga-vulkanen.',
    },
  },
  {
    key: 'bunyonyi',
    coordinates: [29.94, -1.28],
    labelSide: 'r',
    wildlife: ['crane', 'otter', 'birds'],
    en: { name: 'Lake Bunyonyi', shortName: 'Bunyonyi', placeType: 'Lake', about: 'A deep lake dotted with islands and ringed by terraced hills.' },
    nl: { name: 'Lake Bunyonyi', shortName: 'Bunyonyi', placeType: 'Meer', about: 'Een diep meer vol eilandjes, omringd door terrasvormige heuvels.' },
  },
  {
    key: 'mburo',
    coordinates: [30.95, -0.6],
    labelSide: 'r',
    wildlife: ['zebra', 'impala', 'eland', 'topi', 'buffalo', 'hippo', 'leopard'],
    en: {
      name: 'Lake Mburo National Park',
      shortName: 'Lake Mburo',
      placeType: 'National park',
      about: 'Compact park with zebras, impalas and eland, ideal on foot or by bike.',
    },
    nl: {
      name: 'Lake Mburo Nationaal Park',
      shortName: 'Lake Mburo',
      placeType: 'Nationaal park',
      about: "Compact park met zebra's, impala's en elandantilopen, ideaal te voet of op de fiets.",
    },
  },
  // Not in the artifact: overnight stops of the Kidepo and Rwenzori trips.
  {
    key: 'gulu',
    coordinates: [32.3, 2.78],
    labelSide: 'r',
    wildlife: ['birds'],
    en: { name: 'Gulu', placeType: 'Northern town', about: 'The largest town in northern Uganda, a usual overnight stop on the way to Kidepo.' },
    nl: { name: 'Gulu', placeType: 'Stad in het noorden', about: 'De grootste stad van Noord-Oeganda, een gebruikelijke overnachting op weg naar Kidepo.' },
  },
  {
    key: 'kasese',
    coordinates: [30.09, 0.18],
    labelSide: 'r',
    wildlife: ['birds'],
    en: { name: 'Kasese', placeType: 'Gateway town', about: 'Town at the foot of the Rwenzori Mountains and the starting point for treks into the range.' },
    nl: { name: 'Kasese', placeType: 'Uitvalsbasis', about: 'Stadje aan de voet van het Rwenzori-gebergte en het vertrekpunt voor trektochten in de bergen.' },
  },
  {
    key: 'rwenzori',
    coordinates: [29.92, 0.38],
    labelSide: 'l',
    wildlife: ['colobus', 'birds'],
    en: {
      name: 'Rwenzori Mountains National Park',
      shortName: 'Rwenzori',
      placeType: 'Mountain range',
      about: "The 'Mountains of the Moon': glaciers, giant lobelias and Africa's third-highest peak.",
    },
    nl: {
      name: 'Rwenzori Mountains Nationaal Park',
      shortName: 'Rwenzori',
      placeType: 'Gebergte',
      about: "De 'Mountains of the Moon': gletsjers, reuzenlobelia's en de op twee na hoogste top van Afrika.",
    },
  },
]

const KNOWN_PLACES: ReadonlySet<string> = new Set(PLACES.map((p) => p.key))

/** Itinerary `location` text → place. Both languages use the same strings. */
const LOCATION_TO_PLACE: Record<string, PlaceKey> = {
  Kampala: 'kampala',
  Entebbe: 'entebbe',
  Jinja: 'jinja',
  'Sipi Falls': 'sipi',
  Moroto: 'moroto',
  Gulu: 'gulu',
  Kasese: 'kasese',
  'Kidepo Valley NP': 'kidepo',
  'Murchison Falls NP': 'murchison',
  'Kibale Forest': 'kibale',
  'Queen Elizabeth NP': 'qenp',
  Ishasha: 'ishasha',
  Bwindi: 'bwindi',
  'Lake Mutanda': 'mutanda',
  'Lake Bunyonyi': 'bunyonyi',
  'Lake Mburo NP': 'mburo',
}

function placeForLocation(location: string | null | undefined): PlaceKey | null {
  const loc = location?.trim()
  if (!loc) return null
  // The Rwenzori trek sleeps in mountain huts ("Nyabitaba Hut (2,652 m)", …).
  if (/\bHut\b/.test(loc)) return 'rwenzori'
  return LOCATION_TO_PLACE[loc] ?? null
}

/**
 * Places visited on the way, per trip slug (NL and EN share slugs) and day.
 * Taken from the day titles and descriptions: "Departure from Kampala",
 * "via Ziwa Rhino's", "Ishasha & Bwindi", "Mgahinga & Lake Bunyonyi".
 */
const VIA_BY_SLUG: Record<string, Partial<Record<number, PlaceKey[]>>> = {
  '3-dagen-murchison-falls': { 1: ['kampala', 'ziwa'] },
  '5-dagen-kidepo-valley-safari': { 1: ['kampala', 'ziwa'] },
  '5-dagen-chimpansees-en-queen-elizabeth': { 1: ['kampala'] },
  '6-dagen-luxe-safari-tour': { 1: ['kampala'] },
  '6-dagen-primaten-en-safari': { 1: ['kampala'] },
  // The unpublished NL draft of the trip above carries this edited slug.
  '6-dagen-primaten-and-safari': { 1: ['kampala'] },
  '12-dagen-noordoost-oeganda': { 1: ['kampala', 'ziwa'] },
  '12-dagen-noordwest-oeganda': { 2: ['ziwa'], 8: ['ishasha'] },
  '14-dagen-noord-west-zuid-oeganda': { 2: ['ziwa'], 12: ['mgahinga'] },
}

// ---------------------------------------------------------------------------
// Page copy
// ---------------------------------------------------------------------------

const PAGE_COPY: Record<Lang, Record<string, string>> = {
  en: {
    heroTitle: 'Discover Uganda',
    heroTitleAccent: 'route by route',
    heroIntro:
      'Choose one of our trips to trace its route across the country. Hover over or tap any stop to see what you do there and which animals you may meet.',
    legendOvernightLabel: 'Overnight stop',
    legendEnRouteLabel: 'Visited on the way',
    legendRouteLabel: 'Route',
    legendOtherTripLabel: 'Visited on another trip',
    basesLabel: 'bases',
    tripLinkLabel: 'Full trip details',
    wildlifeHeading: 'Wildlife you may see',
    animalFilterHeading: 'Find an animal on this trip',
    footnote:
      "Routes follow each trip's day-by-day programme. Lines join the stops in order and are not road routes; positions are approximate. Wildlife lists show what is commonly seen at each place; sightings are never guaranteed.",
  },
  nl: {
    heroTitle: 'Ontdek Oeganda',
    heroTitleAccent: 'route voor route',
    heroIntro:
      'Kies een van onze reizen en volg de route door het land. Ga met je muis over een stop of tik erop om te zien wat je er doet en welke dieren je er kunt tegenkomen.',
    legendOvernightLabel: 'Overnachting',
    legendEnRouteLabel: 'Onderweg bezocht',
    legendRouteLabel: 'Route',
    legendOtherTripLabel: 'Bezocht op een andere reis',
    basesLabel: 'standplaatsen',
    tripLinkLabel: 'Bekijk alle reisdetails',
    wildlifeHeading: 'Dieren die je kunt zien',
    animalFilterHeading: 'Zoek een dier op deze reis',
    footnote:
      'De routes volgen het dag-tot-dagprogramma van elke reis. De lijnen verbinden de stops in volgorde en zijn geen wegroutes; de posities zijn bij benadering. De dierenlijsten tonen wat je op elke plek vaak ziet; waarnemingen zijn nooit gegarandeerd.',
  },
}

// ---------------------------------------------------------------------------
// Doc builders
// ---------------------------------------------------------------------------

// Hyphens, not dots: dotted IDs are private paths in Sanity.
const placeId = (key: string, lang: Lang) => (lang === 'nl' ? `mapPlace-${key}` : `mapPlace-${key}-en`)
const PAGE_IDS: Record<Lang, string> = { nl: 'routeMapPage', en: 'routeMapPage-en' }
const placeMetaId = (key: string) => `translation-metadata-mapPlace-${key}`
const PAGE_META_ID = 'translation-metadata-routeMapPage'

function shortKey() {
  return randomUUID().replace(/-/g, '').slice(0, 12)
}

/** Same shape as the i18n plugin's own `translation.metadata` entries. */
function translationEntry(language: Lang, ref: string) {
  return {
    _key: shortKey(),
    _type: 'internationalizedArrayReferenceValue',
    language,
    value: { _type: 'reference', _ref: ref, _weak: true },
  }
}

function metadataDoc(id: string, schemaType: string, ids: Record<Lang, string>) {
  return {
    _id: id,
    _type: 'translation.metadata',
    schemaTypes: [schemaType],
    translations: LANGS.map((lang) => translationEntry(lang, ids[lang])),
  }
}

function placeDoc(place: PlaceSeed, lang: Lang) {
  const copy = place[lang]
  const [lng, lat] = place.coordinates
  return {
    _id: placeId(place.key, lang),
    _type: 'mapPlace',
    language: lang,
    key: place.key,
    name: copy.name,
    ...(copy.shortName ? { shortName: copy.shortName } : {}),
    placeType: copy.placeType,
    about: copy.about,
    coordinates: { _type: 'geopoint', lat, lng },
    labelSide: place.labelSide,
    wildlife: place.wildlife,
  }
}

interface SeedDoc {
  _id: string
  _type: string
  [field: string]: unknown
}

function seedDocs() {
  const docs: SeedDoc[] = []
  for (const place of PLACES) {
    for (const lang of LANGS) docs.push(placeDoc(place, lang))
  }
  for (const lang of LANGS) {
    docs.push({ _id: PAGE_IDS[lang], _type: 'routeMapPage', language: lang, ...PAGE_COPY[lang] })
  }
  // Metadata after the docs it points at.
  for (const place of PLACES) {
    docs.push(metadataDoc(placeMetaId(place.key), 'mapPlace', { nl: placeId(place.key, 'nl'), en: placeId(place.key, 'en') }))
  }
  docs.push(metadataDoc(PAGE_META_ID, 'routeMapPage', PAGE_IDS))
  return docs
}

const ref = (id: string) => ({ _type: 'reference', _ref: id })

// ---------------------------------------------------------------------------
// Trips
// ---------------------------------------------------------------------------

interface TripDay {
  _key?: string
  day: number
  title?: string | null
  location?: string | null
  hasPlace: boolean
  hasVia: boolean
  placeKey?: string | null
  viaKeys?: (string | null)[] | null
}

interface TripDoc {
  _id: string
  language?: string | null
  slug?: string | null
  daysCount?: number | null
  itinerary?: TripDay[] | null
}

const TRIPS_QUERY = `*[_type == "trip"]{
  _id, language, "slug": slug.current, daysCount,
  itinerary[]{
    _key, day, title, location,
    "hasPlace": defined(mapPlace), "hasVia": defined(mapVia),
    "placeKey": mapPlace->key, "viaKeys": mapVia[]->key
  }
}`

interface TripPlan {
  trip: TripDoc
  lang: Lang
  set: Record<string, unknown>
  /** Fields left alone because an editor (or a previous run) already set them. */
  kept: number
  /** The itinerary as it will read after the run, for the dry-run printout. */
  after: RouteDayInput[]
}

function planTrip(trip: TripDoc, unmapped: string[]): TripPlan | null {
  const lang = trip.language === 'nl' || trip.language === 'en' ? trip.language : null
  if (!lang) {
    unmapped.push(`${trip._id}: language "${trip.language}" is not nl/en; trip skipped`)
    return null
  }
  const vias = VIA_BY_SLUG[trip.slug ?? ''] ?? {}
  const set: Record<string, unknown> = {}
  const after: RouteDayInput[] = []
  let kept = 0

  for (const item of trip.itinerary ?? []) {
    if (!item._key) {
      unmapped.push(`${trip._id} day ${item.day}: itinerary item has no _key; skipped`)
      continue
    }
    const path = `itinerary[_key=="${item._key}"]`
    const place = placeForLocation(item.location)
    const viaKeys = vias[item.day] ?? []

    if (item.hasPlace) kept++
    else if (place) set[`${path}.mapPlace`] = ref(placeId(place, lang))
    else unmapped.push(`${trip._id} day ${item.day}: location "${item.location ?? ''}" has no map place`)

    if (item.hasVia) kept++
    else if (viaKeys.length) {
      set[`${path}.mapVia`] = viaKeys.map((key) => ({ _key: key, ...ref(placeId(key, lang)) }))
    }

    after.push({
      day: item.day,
      title: item.title,
      placeKey: item.hasPlace ? item.placeKey : place,
      viaKeys: item.hasVia ? item.viaKeys : viaKeys,
    })
  }
  return { trip, lang, set, kept, after }
}

function describeRoute(days: RouteDayInput[]) {
  const route = buildRoute(days, KNOWN_PLACES)
  const stops = route.stops.map((s) => `${s.placeKey}${s.enRoute ? '*' : ''}:${s.days.join(',')}`).join('  ')
  return { stops, bases: countBases(route) }
}

// ---------------------------------------------------------------------------
// Run
// ---------------------------------------------------------------------------

async function existingIds(ids: string[]) {
  return new Set(await client.fetch<string[]>(`*[_id in $ids]._id`, { ids }))
}

async function seed() {
  const docs = seedDocs()
  const existing = await existingIds(docs.map((d) => d._id))
  const toCreate = docs.filter((d) => !existing.has(d._id))

  console.log(`Docs: ${docs.length} planned, ${toCreate.length} to create, ${existing.size} already exist (left as is)`)
  for (const type of ['mapPlace', 'routeMapPage', 'translation.metadata']) {
    const ofType = docs.filter((d) => d._type === type)
    console.log(`  ${type}: ${ofType.length} (${ofType.filter((d) => !existing.has(d._id)).length} new)`)
  }

  const trips = await client.fetch<TripDoc[]>(TRIPS_QUERY)
  trips.sort(
    (a, b) =>
      (a.language ?? '').localeCompare(b.language ?? '') ||
      (a.daysCount ?? 0) - (b.daysCount ?? 0) ||
      a._id.localeCompare(b._id),
  )
  const unmapped: string[] = []
  const plans = trips.map((t) => planTrip(t, unmapped)).filter((p): p is TripPlan => p !== null)

  console.log(`\nTrips: ${trips.length} docs (${trips.filter((t) => t._id.startsWith('drafts.')).length} draft)`)
  for (const plan of plans) {
    const { stops, bases } = describeRoute(plan.after)
    const draft = plan.trip._id.startsWith('drafts.') ? ' [draft]' : ''
    const changes = `${Object.keys(plan.set).length} fields to set${plan.kept ? `, ${plan.kept} kept` : ''}`
    console.log(`\n  [${plan.lang}] ${plan.trip.slug}${draft}  (${plan.trip._id}; ${bases} bases; ${changes})`)
    console.log(`     ${stops}`)
  }
  console.log(`\n  * = visited on the way`)
  console.log(unmapped.length ? `\nNot mapped:\n  ${unmapped.join('\n  ')}` : '\nNot mapped: none')

  if (DRY_RUN) {
    console.log('\nDry run: nothing written. Re-run with --run to apply.')
    return
  }

  // Places and pages first, so the trips' (strong) references resolve.
  if (toCreate.length) {
    const tx = client.transaction()
    for (const doc of docs) tx.createIfNotExists(doc)
    await tx.commit()
    console.log(`\nCreated ${toCreate.length} docs.`)
  }

  const patches = plans.filter((p) => Object.keys(p.set).length)
  if (patches.length) {
    const tx = client.transaction()
    for (const plan of patches) tx.patch(plan.trip._id, (p) => p.setIfMissing(plan.set))
    await tx.commit()
  }
  console.log(`Patched ${patches.length} trip docs.`)
}

async function undo() {
  const trips = await client.fetch<TripDoc[]>(TRIPS_QUERY)
  const unsets = trips
    .map((trip) => ({
      id: trip._id,
      paths: (trip.itinerary ?? []).flatMap((item) =>
        item._key
          ? [
              ...(item.hasPlace ? [`itinerary[_key=="${item._key}"].mapPlace`] : []),
              ...(item.hasVia ? [`itinerary[_key=="${item._key}"].mapVia`] : []),
            ]
          : [],
      ),
    }))
    .filter((u) => u.paths.length)

  const docIds = seedDocs().map((d) => d._id)
  const deleteIds = [...docIds, ...docIds.filter((id) => !id.startsWith('translation-')).map((id) => `drafts.${id}`)]
  const existing = await existingIds(deleteIds)

  console.log(`Undo: unset map fields on ${unsets.length} trip docs (${unsets.reduce((n, u) => n + u.paths.length, 0)} fields)`)
  console.log(`      delete ${existing.size} of ${deleteIds.length} seeded doc IDs (the rest don't exist)`)

  if (DRY_RUN) {
    console.log('\nDry run: nothing written. Re-run with --undo --run to apply.')
    return
  }

  // References first, or the places can't be deleted.
  if (unsets.length) {
    const tx = client.transaction()
    for (const u of unsets) tx.patch(u.id, (p) => p.unset(u.paths))
    await tx.commit()
  }
  if (existing.size) {
    const tx = client.transaction()
    for (const id of existing) tx.delete(id)
    await tx.commit()
  }
  console.log('Undone.')
}

;(UNDO ? undo() : seed()).catch((err) => {
  console.error(err)
  process.exit(1)
})

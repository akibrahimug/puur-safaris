/**
 * Fixed wildlife taxonomy for the route map.
 *
 * `mapPlace.wildlife` in the CMS stores these keys (the Studio shows them as a
 * checkbox list), the public labels live in the `routeMap.animals` dictionary
 * block, and the filter-bar icons are keyed by `BIG_ANIMALS`.
 */

export const ANIMAL_KEYS = [
  'gorilla',
  'chimp',
  'golden',
  'colobus',
  'rhino',
  'lion',
  'treelion',
  'leopard',
  'cheetah',
  'elephant',
  'giraffe',
  'buffalo',
  'hippo',
  'croc',
  'zebra',
  'kob',
  'impala',
  'eland',
  'topi',
  'ostrich',
  'shoebill',
  'crane',
  'fisheagle',
  'otter',
  'marabou',
  'birds',
] as const

export type AnimalKey = (typeof ANIMAL_KEYS)[number]

/** Animals offered as filter buttons ("find an animal on this trip"), in display order. */
export const BIG_ANIMALS = [
  'gorilla',
  'chimp',
  'golden',
  'rhino',
  'treelion',
  'lion',
  'leopard',
  'cheetah',
  'elephant',
  'giraffe',
  'hippo',
  'zebra',
  'shoebill',
] as const satisfies readonly AnimalKey[]

export type BigAnimalKey = (typeof BIG_ANIMALS)[number]

export function isAnimalKey(value: string): value is AnimalKey {
  return (ANIMAL_KEYS as readonly string[]).includes(value)
}

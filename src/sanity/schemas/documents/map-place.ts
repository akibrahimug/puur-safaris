import { defineField, defineType } from 'sanity'
import { ANIMAL_KEYS, type AnimalKey } from '../../../lib/route-map/animals'

// Studio titles for the fixed wildlife taxonomy. Typed as a full Record so a
// new key in ANIMAL_KEYS fails type-checking until it gets a title here.
const ANIMAL_TITLES: Record<AnimalKey, string> = {
  gorilla: "Berggorilla's",
  chimp: 'Chimpansees',
  golden: 'Goudapen',
  colobus: 'Colobusapen',
  rhino: 'Witte neushoorns',
  lion: 'Leeuwen',
  treelion: 'Boomklimmende leeuwen',
  leopard: 'Luipaarden',
  cheetah: 'Jachtluipaarden',
  elephant: 'Olifanten',
  giraffe: 'Rothschildgiraffen',
  buffalo: 'Buffels',
  hippo: 'Nijlpaarden',
  croc: 'Nijlkrokodillen',
  zebra: "Zebra's",
  kob: 'Oegandese kobs',
  impala: "Impala's",
  eland: 'Elandantilopen',
  topi: "Topi's",
  ostrich: 'Struisvogels',
  shoebill: 'Schoenbekooievaar',
  crane: 'Kroonkraanvogels',
  fisheagle: 'Afrikaanse zeearenden',
  otter: 'Otters',
  marabou: 'Maraboes',
  birds: 'Rijke vogelwereld',
}

export default defineType({
  name: 'mapPlace',
  title: 'Kaartlocaties',
  type: 'document',
  fields: [
    defineField({
      name: 'name',
      title: 'Naam',
      type: 'string',
      description: 'Volledige naam, bijv. "Murchison Falls Nationaal Park".',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'shortName',
      title: 'Korte naam',
      type: 'string',
      description: 'Label op de kaart, bijv. "Murchison Falls". Leeg = volledige naam.',
    }),
    defineField({
      name: 'key',
      title: 'Sleutel',
      type: 'string',
      description:
        'Interne sleutel (kleine letters, cijfers en streepjes), bijv. "murchison". Koppelt de NL- en EN-versie; niet wijzigen na publicatie.',
      readOnly: ({ document }) => document?.language === 'en',
      validation: (Rule) =>
        Rule.required().regex(/^[a-z0-9-]+$/, { name: 'sleutel' }),
    }),
    defineField({
      name: 'coordinates',
      title: 'Coördinaten',
      type: 'geopoint',
      description: 'Positie van de stip op de routekaart.',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'labelSide',
      title: 'Positie van het label',
      type: 'string',
      description: 'Aan welke kant van de stip de naam op de kaart staat.',
      options: {
        list: [
          { value: 'r', title: 'Rechts' },
          { value: 'l', title: 'Links' },
          { value: 't', title: 'Boven' },
          { value: 'b', title: 'Onder' },
        ],
        layout: 'radio',
        direction: 'horizontal',
      },
      initialValue: 'r',
    }),
    defineField({
      name: 'placeType',
      title: 'Soort plek',
      type: 'string',
      description: 'Bijv. "Nationaal park", "Meer" of "Hoofdstad".',
    }),
    defineField({
      name: 'about',
      title: 'Korte omschrijving',
      type: 'text',
      rows: 2,
      description: 'Eén zin, getoond in de tooltip op de routekaart.',
      validation: (Rule) => Rule.max(200),
    }),
    defineField({
      name: 'wildlife',
      title: 'Dieren die je er kunt zien',
      type: 'array',
      of: [{ type: 'string' }],
      options: {
        list: ANIMAL_KEYS.map((key) => ({ value: key, title: ANIMAL_TITLES[key] })),
        layout: 'grid',
      },
    }),
  ],
  orderings: [
    {
      title: 'Naam',
      name: 'nameAsc',
      by: [{ field: 'name', direction: 'asc' }],
    },
  ],
  preview: {
    select: { title: 'name', subtitle: 'placeType' },
  },
})

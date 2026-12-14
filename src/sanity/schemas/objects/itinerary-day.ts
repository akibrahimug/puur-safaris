import { defineField, defineType, type ReferenceFilterResolver } from 'sanity'

// Editors only see map places in the same language as the trip they're
// editing (each place exists as an NL and an EN sibling).
const sameLanguagePlaces: ReferenceFilterResolver = ({ document }) => ({
  filter: 'language == $lang',
  params: { lang: typeof document?.language === 'string' ? document.language : 'nl' },
})

export default defineType({
  name: 'itineraryDay',
  title: 'Reisschema Dag',
  type: 'object',
  fields: [
    defineField({
      name: 'day',
      title: 'Dag Nummer',
      type: 'number',
      validation: (Rule) => Rule.required().min(1),
    }),
    defineField({
      name: 'title',
      title: 'Dag Titel',
      type: 'string',
      description: 'Bijv. "Aankomst Nairobi & transfer naar lodge"',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'description',
      title: 'Beschrijving van de dag',
      type: 'text',
      rows: 4,
    }),
    defineField({
      name: 'location',
      title: 'Locatie / Verblijf',
      type: 'string',
      description: 'Bijv. "Amboseli Serena Lodge"',
    }),
    defineField({
      name: 'mapPlace',
      title: 'Kaartlocatie (overnachting)',
      type: 'reference',
      to: [{ type: 'mapPlace' }],
      description: 'Waar je deze nacht slaapt. Bepaalt de stip en de route op de routekaart.',
      options: { filter: sameLanguagePlaces },
      validation: (Rule) =>
        Rule.required().warning('Zonder kaartlocatie verschijnt deze dag niet op de routekaart.'),
    }),
    defineField({
      name: 'mapVia',
      title: 'Onderweg bezocht (kaart)',
      type: 'array',
      of: [{ type: 'reference', to: [{ type: 'mapPlace' }], options: { filter: sameLanguagePlaces } }],
      description: 'Plekken die je deze dag onderweg bezoekt zonder er te overnachten, in volgorde.',
    }),
    defineField({
      name: 'meals',
      title: 'Inbegrepen Maaltijden',
      type: 'array',
      of: [{ type: 'string' }],
      options: {
        list: [
          { value: 'breakfast', title: 'Ontbijt' },
          { value: 'lunch', title: 'Lunch' },
          { value: 'dinner', title: 'Diner' },
        ],
        layout: 'grid',
      },
    }),
  ],
  preview: {
    select: { title: 'title', subtitle: 'day', place: 'mapPlace.name' },
    prepare({ title, subtitle, place }) {
      return {
        title: `Dag ${subtitle}: ${title}`,
        subtitle: place ?? 'Geen kaartlocatie',
      }
    },
  },
})

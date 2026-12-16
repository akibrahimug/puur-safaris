import { defineField, defineType } from 'sanity'

export default defineType({
  name: 'routeMapPage',
  title: 'Routekaart Pagina',
  type: 'document',
  groups: [
    { name: 'hero', title: 'Hero', default: true },
    { name: 'map', title: 'Kaart & Lijst' },
    { name: 'seo', title: 'SEO' },
  ],
  fields: [
    // ─── HERO ────────────────────────────────────────────────────────
    defineField({
      name: 'heroTitle',
      title: 'Hero Titel',
      type: 'string',
      group: 'hero',
      description: 'Bijv. "Ontdek Oeganda".',
    }),
    defineField({
      name: 'heroTitleAccent',
      title: 'Hero Titel Accent',
      type: 'string',
      group: 'hero',
      description: 'Tweede regel in lichtgroen, bijv. "route voor route".',
    }),
    defineField({
      name: 'heroIntro',
      title: 'Hero Introductie',
      type: 'text',
      rows: 3,
      group: 'hero',
    }),

    // ─── MAP & LIST ──────────────────────────────────────────────────
    defineField({
      name: 'legendOvernightLabel',
      title: 'Legenda: overnachting',
      type: 'string',
      group: 'map',
      description: 'Bijv. "Overnachting".',
    }),
    defineField({
      name: 'legendEnRouteLabel',
      title: 'Legenda: onderweg bezocht',
      type: 'string',
      group: 'map',
      description: 'Bijv. "Onderweg bezocht". Wordt ook in de tooltip gebruikt.',
    }),
    defineField({
      name: 'legendRouteLabel',
      title: 'Legenda: route',
      type: 'string',
      group: 'map',
      description: 'Bijv. "Route".',
    }),
    defineField({
      name: 'legendOtherTripLabel',
      title: 'Legenda: andere reis',
      type: 'string',
      group: 'map',
      description: 'Bijv. "Bezocht op een andere reis".',
    }),
    defineField({
      name: 'basesLabel',
      title: 'Label aantal standplaatsen',
      type: 'string',
      group: 'map',
      description: 'Achter het aantal overnachtingsplekken, bijv. "standplaatsen".',
    }),
    defineField({
      name: 'tripLinkLabel',
      title: 'Link naar reisdetails',
      type: 'string',
      group: 'map',
      description: 'Bijv. "Bekijk alle reisdetails".',
    }),
    defineField({
      name: 'wildlifeHeading',
      title: 'Kop dieren in tooltip',
      type: 'string',
      group: 'map',
      description: 'Bijv. "Dieren die je kunt zien".',
    }),
    defineField({
      name: 'animalFilterHeading',
      title: 'Kop dierenfilter',
      type: 'string',
      group: 'map',
      description: 'Bijv. "Zoek een dier op deze reis".',
    }),
    defineField({
      name: 'footnote',
      title: 'Voetnoot',
      type: 'text',
      rows: 3,
      group: 'map',
      description: 'Kleine toelichting onder de kaart.',
    }),

    // ─── SEO ─────────────────────────────────────────────────────────
    defineField({
      name: 'seo',
      title: 'SEO',
      type: 'seoFields',
      group: 'seo',
    }),
  ],
  preview: {
    prepare: () => ({ title: 'Routekaart Pagina' }),
  },
})

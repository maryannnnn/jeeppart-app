import { getPayload } from 'payload'

import config from '../src/payload.config'
import { engineTypeSeeds } from '../src/data/vehicle-taxonomy'

const families = [
  { slug: 'wrangler', title: 'Wrangler', displayOrder: 1 },
  { slug: 'grand-cherokee', title: 'Grand Cherokee', displayOrder: 2 },
  { slug: 'cherokee', title: 'Cherokee', displayOrder: 3 },
  { slug: 'compass', title: 'Compass', displayOrder: 4 },
  { slug: 'renegade', title: 'Renegade', displayOrder: 5 },
]

function spanFromSlug(slug: string): { from: number; to: number } | null {
  const range = slug.match(/(?:19|20)\d{2}-(?:19|20)\d{2}$/)
  if (range) {
    const [from, to] = range[0].split('-').map(Number)
    return { from, to }
  }
  const single = slug.match(/(?:19|20)\d{2}$/)
  if (!single) return null
  const year = Number(single[0])
  return { from: year, to: year }
}

const modelLinks: Record<string, { family: string; generation: string }> = {
  'jeep-wrangler-jk-2007-2015': { family: 'wrangler', generation: 'JK' },
  'jeep-wrangler-unlimited-jk-2007-2015': { family: 'wrangler', generation: 'JK' },
  'jeep-wrangler-jl-2018': { family: 'wrangler', generation: 'JL' },
  'jeep-grand-cherokee-wk2-2010-2012': { family: 'grand-cherokee', generation: 'WK2' },
  'jeep-grand-cherokee-wk2-2013-2015': { family: 'grand-cherokee', generation: 'WK2' },
  'jeep-grand-cherokee-wk2-2016-2018': { family: 'grand-cherokee', generation: 'WK2' },
  'jeep-cherokee-kl-2014-2015': { family: 'cherokee', generation: 'KL' },
  'jeep-compass-2011-2015': { family: 'compass', generation: '' },
  'jeep-compass-mp-2017-2018': { family: 'compass', generation: 'MP' },
  'jeep-renegade-2014-2016': { family: 'renegade', generation: '' },
}

async function main() {
  const payload = await getPayload({ config })

  try {
    const makes = await payload.find({
      collection: 'vehicle-makes',
      depth: 0,
      limit: 1,
      where: { slug: { equals: 'jeep' } },
    })
    const jeep = makes.docs[0]

    const familyIds = new Map<string, number>()
    let familiesCreated = 0
    for (const family of families) {
      const existing = await payload.find({
        collection: 'vehicle-model-families',
        depth: 0,
        limit: 1,
        where: { slug: { equals: family.slug } },
      })
      if (existing.docs[0]) {
        familyIds.set(family.slug, existing.docs[0].id)
        continue
      }
      const created = await payload.create({
        collection: 'vehicle-model-families',
        depth: 0,
        data: {
          title: family.title,
          slug: family.slug,
          displayOrder: family.displayOrder,
          generateSlug: false,
          ...(jeep ? { make: jeep.id } : {}),
        },
      })
      familyIds.set(family.slug, created.id)
      familiesCreated += 1
    }

    const models = await payload.find({
      collection: 'vehicle-models',
      depth: 0,
      limit: 100,
      pagination: false,
    })

    let linked = 0
    const untouchedSlugs: string[] = []
    for (const model of models.docs) {
      const link = model.slug ? modelLinks[model.slug] : undefined
      if (!link) {
        untouchedSlugs.push(model.slug)
        continue
      }

      const data: {
        family?: number
        generation?: string
        make?: number
        yearFrom?: number
        yearTo?: number
        years?: number[]
      } = {}

      if (!model.family) {
        const familyId = familyIds.get(link.family)
        if (familyId) data.family = familyId
      }
      if (!model.generation && link.generation) data.generation = link.generation
      if (!model.make && jeep) data.make = jeep.id

      const span = model.slug ? spanFromSlug(model.slug) : null
      if (span && model.yearFrom == null && model.yearTo == null) {
        data.yearFrom = span.from
        data.yearTo = span.to
      }

      const yearFrom = data.yearFrom ?? model.yearFrom
      const yearTo = data.yearTo ?? model.yearTo
      if ((!model.years || model.years.length === 0) && yearFrom != null && yearTo != null) {
        const years = await payload.find({
          collection: 'vehicle-years',
          depth: 0,
          limit: 100,
          pagination: false,
          where: {
            and: [
              { year: { greater_than_equal: yearFrom } },
              { year: { less_than_equal: yearTo } },
            ],
          },
        })
        if (years.docs.length > 0) data.years = years.docs.map((year) => year.id)
      }

      if (Object.keys(data).length === 0) continue
      await payload.update({ collection: 'vehicle-models', id: model.id, depth: 0, data })
      linked += 1
    }

    let enginesCreated = 0
    for (const engine of engineTypeSeeds) {
      const existing = await payload.find({
        collection: 'engine-types',
        depth: 0,
        limit: 1,
        where: {
          or: [{ slug: { equals: engine.slug } }, { title: { equals: engine.title } }],
        },
      })
      if (existing.docs[0]) continue
      await payload.create({
        collection: 'engine-types',
        depth: 0,
        data: {
          title: engine.title,
          slug: engine.slug,
          displayOrder: engine.displayOrder,
          featured: false,
          generateSlug: false,
          published: true,
        },
      })
      enginesCreated += 1
    }

    const saved = await payload.find({
      collection: 'vehicle-models',
      depth: 0,
      limit: 20,
      pagination: false,
      sort: 'displayOrder',
    })

    console.log(
      JSON.stringify(
        {
          enginesCreated,
          familiesCreated,
          linked,
          models: saved.docs.map((model) => ({
            slug: model.slug,
            generation: model.generation || null,
            family: model.family || null,
            yearFrom: model.yearFrom ?? null,
            yearTo: model.yearTo ?? null,
            years: Array.isArray(model.years) ? model.years.length : 0,
          })),
          untouchedSlugs,
        },
        null,
        2,
      ),
    )
  } finally {
    await payload.destroy()
  }
}

await main()

import { getPayload, type Payload } from 'payload'

import config from '../src/payload.config'

type GenerationSeed = {
  slug: string
  title: string
  code: string
  model: string
  yearFrom: number
  yearTo: number
  ongoing?: boolean
  sourceNote: string
}

const families = [
  { slug: 'gladiator', title: 'Gladiator', displayOrder: 6 },
  { slug: 'liberty', title: 'Liberty', displayOrder: 7 },
  { slug: 'commander', title: 'Commander', displayOrder: 8 },
  { slug: 'patriot', title: 'Patriot', displayOrder: 9 },
  { slug: 'wagoneer', title: 'Wagoneer', displayOrder: 10 },
  { slug: 'grand-wagoneer', title: 'Grand Wagoneer', displayOrder: 11 },
]

const generations: GenerationSeed[] = [
  {
    slug: 'wrangler-yj',
    title: 'Wrangler YJ',
    code: 'YJ',
    model: 'wrangler',
    yearFrom: 1987,
    yearTo: 1995,
    sourceNote: 'US model years 1987–1995. В отдельных хрониках Jeep встречается 1996, поэтому 1996 не добавлен.',
  },
  {
    slug: 'wrangler-tj',
    title: 'Wrangler TJ',
    code: 'TJ',
    model: 'wrangler',
    yearFrom: 1997,
    yearTo: 2006,
    sourceNote: 'US model years 1997–2006.',
  },
  {
    slug: 'wrangler-jk',
    title: 'Wrangler JK',
    code: 'JK',
    model: 'wrangler',
    yearFrom: 2007,
    yearTo: 2018,
    sourceNote: 'US model years 2007–2018. В 2018 JK продавался вместе с JL; выпуск JK закончился 27 апреля 2018.',
  },
  {
    slug: 'wrangler-jl',
    title: 'Wrangler JL',
    code: 'JL',
    model: 'wrangler',
    yearFrom: 2018,
    yearTo: 2026,
    ongoing: true,
    sourceNote: 'US model years с 2018. Сочетания созданы по 2026, последний год справочника, выпуск на этом не заканчивается.',
  },
  {
    slug: 'grand-cherokee-zj',
    title: 'Grand Cherokee ZJ',
    code: 'ZJ',
    model: 'grand-cherokee',
    yearFrom: 1993,
    yearTo: 1998,
    sourceNote: 'US model years 1993–1998.',
  },
  {
    slug: 'grand-cherokee-wj',
    title: 'Grand Cherokee WJ',
    code: 'WJ',
    model: 'grand-cherokee',
    yearFrom: 1999,
    yearTo: 2004,
    sourceNote: 'US model years 1999–2004.',
  },
  {
    slug: 'grand-cherokee-wk',
    title: 'Grand Cherokee WK',
    code: 'WK',
    model: 'grand-cherokee',
    yearFrom: 2005,
    yearTo: 2010,
    sourceNote: 'US model years 2005–2010.',
  },
  {
    slug: 'grand-cherokee-wk2',
    title: 'Grand Cherokee WK2',
    code: 'WK2',
    model: 'grand-cherokee',
    yearFrom: 2011,
    yearTo: 2021,
    sourceNote: 'US model years 2011–2021. 2010 и пересечение с WL в 2021–2022 не добавлены: источники расходятся.',
  },
  {
    slug: 'grand-cherokee-wl',
    title: 'Grand Cherokee WL',
    code: 'WL',
    model: 'grand-cherokee',
    yearFrom: 2022,
    yearTo: 2026,
    ongoing: true,
    sourceNote: 'US model years с 2022. Пересечение с WK2 в 2021 не добавлено.',
  },
  {
    slug: 'cherokee-xj',
    title: 'Cherokee XJ',
    code: 'XJ',
    model: 'cherokee',
    yearFrom: 1984,
    yearTo: 2001,
    sourceNote: 'US model years 1984–2001.',
  },
  {
    slug: 'cherokee-kl',
    title: 'Cherokee KL',
    code: 'KL',
    model: 'cherokee',
    yearFrom: 2014,
    yearTo: 2023,
    sourceNote: 'US model years 2014–2023.',
  },
  {
    slug: 'liberty-kj',
    title: 'Liberty KJ',
    code: 'KJ',
    model: 'liberty',
    yearFrom: 2002,
    yearTo: 2007,
    sourceNote: 'US model years 2002–2007. За пределами Северной Америки модель называлась Cherokee.',
  },
  {
    slug: 'liberty-kk',
    title: 'Liberty KK',
    code: 'KK',
    model: 'liberty',
    yearFrom: 2008,
    yearTo: 2012,
    sourceNote: 'Последний US model year 2012. 2013 для других рынков не добавлен.',
  },
  {
    slug: 'commander-xk',
    title: 'Commander XK',
    code: 'XK',
    model: 'commander',
    yearFrom: 2006,
    yearTo: 2010,
    sourceNote: 'US model years 2006–2010.',
  },
  {
    slug: 'patriot-mk',
    title: 'Patriot MK',
    code: 'MK',
    model: 'patriot',
    yearFrom: 2007,
    yearTo: 2017,
    sourceNote: 'US model years 2007–2017.',
  },
  {
    slug: 'compass-mk',
    title: 'Compass MK',
    code: 'MK',
    model: 'compass',
    yearFrom: 2007,
    yearTo: 2017,
    sourceNote: 'US model years 2007–2017. В 2017 продавался вместе с MP.',
  },
  {
    slug: 'compass-mp',
    title: 'Compass MP',
    code: 'MP',
    model: 'compass',
    yearFrom: 2017,
    yearTo: 2024,
    sourceNote: 'US model years 2017–2024. 2025 не добавлен: источники расходятся между MP и следующим поколением.',
  },
  {
    slug: 'renegade-bu',
    title: 'Renegade BU',
    code: 'BU',
    model: 'renegade',
    yearFrom: 2015,
    yearTo: 2023,
    sourceNote: 'US model years 2015–2023. 2014 не добавлен: для североамериканского model year он не подтверждён.',
  },
  {
    slug: 'gladiator-jt',
    title: 'Gladiator JT',
    code: 'JT',
    model: 'gladiator',
    yearFrom: 2020,
    yearTo: 2026,
    ongoing: true,
    sourceNote: 'Первый US model year 2020. Календарное производство началось в 2019, отдельное сочетание 2019 не создано.',
  },
  {
    slug: 'wagoneer-ws',
    title: 'Wagoneer WS',
    code: 'WS',
    model: 'wagoneer',
    yearFrom: 2022,
    yearTo: 2026,
    ongoing: true,
    sourceNote: 'Текущий Wagoneer, US model years с 2022. Исторический SJ сюда не смешан.',
  },
  {
    slug: 'grand-wagoneer-ws',
    title: 'Grand Wagoneer WS',
    code: 'WS',
    model: 'grand-wagoneer',
    yearFrom: 2022,
    yearTo: 2026,
    ongoing: true,
    sourceNote: 'Текущий Grand Wagoneer, US model years с 2022.',
  },
]

const pageLinks: Record<string, string> = {
  'jeep-wrangler-jk-2007-2015': 'wrangler-jk',
  'jeep-wrangler-unlimited-jk-2007-2015': 'wrangler-jk',
  'jeep-wrangler-jl-2018': 'wrangler-jl',
  'jeep-grand-cherokee-wk2-2010-2012': 'grand-cherokee-wk2',
  'jeep-grand-cherokee-wk2-2013-2015': 'grand-cherokee-wk2',
  'jeep-grand-cherokee-wk2-2016-2018': 'grand-cherokee-wk2',
  'jeep-cherokee-kl-2014-2015': 'cherokee-kl',
  'jeep-compass-2011-2015': 'compass-mk',
  'jeep-compass-mp-2017-2018': 'compass-mp',
  'jeep-renegade-2014-2016': 'renegade-bu',
}

async function ensureYear(payload: Payload, year: number) {
  const existing = await payload.find({
    collection: 'vehicle-years',
    depth: 0,
    limit: 1,
    where: { year: { equals: year } },
  })
  if (existing.docs[0]) return existing.docs[0]
  return payload.create({
    collection: 'vehicle-years',
    depth: 0,
    data: {
      displayOrder: year,
      generateSlug: false,
      published: true,
      slug: String(year),
      title: String(year),
      year,
    },
  })
}

async function main() {
  const payload = await getPayload({ config })
  try {
    const jeepResult = await payload.find({
      collection: 'vehicle-makes',
      depth: 0,
      limit: 1,
      where: { slug: { equals: 'jeep' } },
    })
    const jeep = jeepResult.docs[0]
    if (!jeep) throw new Error('Марка Jeep не найдена, новые марки не создавались.')

    let familiesCreated = 0
    const familyIds = new Map<string, number>()
    const existingFamilies = await payload.find({
      collection: 'vehicle-model-families',
      depth: 0,
      limit: 100,
      pagination: false,
    })
    for (const family of existingFamilies.docs) {
      if (family.slug) familyIds.set(family.slug, family.id)
    }
    for (const family of families) {
      if (familyIds.has(family.slug)) continue
      const created = await payload.create({
        collection: 'vehicle-model-families',
        depth: 0,
        data: {
          displayOrder: family.displayOrder,
          generateSlug: false,
          make: jeep.id,
          slug: family.slug,
          title: family.title,
        },
      })
      familyIds.set(family.slug, created.id)
      familiesCreated += 1
    }

    let yearsCreated = 0
    for (let year = 1984; year <= 2026; year += 1) {
      const before = await payload.find({
        collection: 'vehicle-years',
        depth: 0,
        limit: 1,
        where: { year: { equals: year } },
      })
      if (!before.docs[0]) yearsCreated += 1
      await ensureYear(payload, year)
    }

    let generationsCreated = 0
    const generationIds = new Map<string, number>()
    for (const generation of generations) {
      const modelId = familyIds.get(generation.model)
      if (!modelId) continue
      const existing = await payload.find({
        collection: 'vehicle-generations',
        depth: 0,
        limit: 1,
        where: { slug: { equals: generation.slug } },
      })
      if (existing.docs[0]) {
        generationIds.set(generation.slug, existing.docs[0].id)
        continue
      }
      const created = await payload.create({
        collection: 'vehicle-generations',
        depth: 0,
        data: {
          active: true,
          code: generation.code,
          generateSlug: false,
          make: jeep.id,
          model: modelId,
          ongoing: Boolean(generation.ongoing),
          slug: generation.slug,
          sourceNote: generation.sourceNote,
          title: generation.title,
          yearFrom: generation.yearFrom,
          yearTo: generation.yearTo,
        },
      })
      generationIds.set(generation.slug, created.id)
      generationsCreated += 1
    }

    const wranglerGenerations = ['wrangler-yj', 'wrangler-tj', 'wrangler-jk', 'wrangler-jl']
      .map((slug) => generationIds.get(slug))
      .filter((id): id is number => typeof id === 'number')
    const fourDoor = ['wrangler-jk', 'wrangler-jl']
      .map((slug) => generationIds.get(slug))
      .filter((id): id is number => typeof id === 'number')

    const bodySeeds = [
      {
        slug: '2-door',
        title: '2-Door',
        description: 'Двухдверный кузов Wrangler.',
        generations: wranglerGenerations,
      },
      {
        slug: '4-door',
        title: '4-Door',
        description: 'Четырёхдверный кузов Wrangler. На JK и JL эта версия называется Unlimited, отдельным поколением не является.',
        generations: fourDoor,
      },
    ]
    let bodiesCreated = 0
    for (const body of bodySeeds) {
      const existing = await payload.find({
        collection: 'vehicle-body-styles',
        depth: 0,
        limit: 1,
        where: { slug: { equals: body.slug } },
      })
      if (existing.docs[0]) continue
      await payload.create({
        collection: 'vehicle-body-styles',
        depth: 0,
        data: { ...body, generateSlug: false },
      })
      bodiesCreated += 1
    }

    const jk = generationIds.get('wrangler-jk')
    const jl = generationIds.get('wrangler-jl')
    const trimSeeds = [
      { slug: 'sahara', title: 'Sahara', generations: [jk, jl].filter((id): id is number => typeof id === 'number'), description: 'Комплектация JK и JL, не поколение.' },
      { slug: 'rubicon', title: 'Rubicon', generations: [jk, jl].filter((id): id is number => typeof id === 'number'), description: 'Комплектация JK и JL. Год появления отдельных версий вроде Rubicon 392 не обобщался.' },
      { slug: 'sport', title: 'Sport', generations: jl ? [jl] : [], description: 'Базовая комплектация JL. Для раннего JK отдельно не добавлена: сначала использовалось обозначение X.' },
      { slug: 'sport-s', title: 'Sport S', generations: jl ? [jl] : [], description: 'Комплектация JL.' },
    ]
    let trimsCreated = 0
    for (const trim of trimSeeds) {
      const existing = await payload.find({
        collection: 'vehicle-trims',
        depth: 0,
        limit: 1,
        where: { slug: { equals: trim.slug } },
      })
      if (existing.docs[0] || trim.generations.length === 0) continue
      await payload.create({
        collection: 'vehicle-trims',
        depth: 0,
        data: { ...trim, generateSlug: false },
      })
      trimsCreated += 1
    }

    let fitmentsCreated = 0
    for (const generation of generations) {
      const generationId = generationIds.get(generation.slug)
      const modelId = familyIds.get(generation.model)
      if (!generationId || !modelId) continue
      for (let year = generation.yearFrom; year <= generation.yearTo; year += 1) {
        const yearDoc = await ensureYear(payload, year)
        const key = ['fit', modelId, generationId, yearDoc.id, 'any-body', 'any-trim', 'any-engine'].join(':')
        const existing = await payload.find({
          collection: 'vehicle-fitments',
          depth: 0,
          limit: 1,
          where: { key: { equals: key } },
        })
        if (existing.docs[0]) continue
        await payload.create({
          collection: 'vehicle-fitments',
          depth: 0,
          data: {
            generation: generationId,
            key,
            label: `${generation.title} ${year}`,
            make: jeep.id,
            model: modelId,
            status: 'verified',
            year: yearDoc.id,
          },
        })
        fitmentsCreated += 1
      }
    }

    let pagesLinked = 0
    for (const [pageSlug, generationSlug] of Object.entries(pageLinks)) {
      const generationId = generationIds.get(generationSlug)
      if (!generationId) continue
      const pages = await payload.find({
        collection: 'vehicle-models',
        depth: 0,
        limit: 1,
        where: { slug: { equals: pageSlug } },
      })
      const page = pages.docs[0]
      if (!page || page.generationRecord) continue
      await payload.update({
        collection: 'vehicle-models',
        id: page.id,
        depth: 0,
        data: { generationRecord: generationId },
      })
      pagesLinked += 1
    }

    console.log(
      JSON.stringify(
        {
          bodiesCreated,
          familiesCreated,
          fitmentsCreated,
          generationsCreated,
          pagesLinked,
          trimsCreated,
          yearsCreated,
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

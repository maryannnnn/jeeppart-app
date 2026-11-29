import { readFileSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { tmpdir } from 'node:os'

import { getPayload, type Payload } from 'payload'

import config from '../src/payload.config'

const legacyProducts = JSON.parse(
  readFileSync(fileURLToPath(new URL('./legacy-products.json', import.meta.url)), 'utf8'),
) as LegacyProduct[]

type LegacyProduct = {
  status: number
  path: string
  sku: string
  title: string
  h1: string
  price: string
  meta: string
  categories: Array<{ href: string; text: string }>
  subcategories: Array<{ href: string; text: string }>
  models: Array<{ href: string; text: string }>
  oem: string
  manufacturer: string
  images: string[]
}

const pageYears: Record<string, number[]> = {
  'jeep-wrangler-jl-2018': [2018],
  'jeep-grand-cherokee-wk2-2010-2012': [2010, 2011, 2012],
  'jeep-grand-cherokee-wk2-2013-2015': [2013, 2014, 2015],
  'jeep-grand-cherokee-wk2-2016-2018': [2016, 2017, 2018],
  'jeep-compass-mp-2017-2018': [2017, 2018],
}

const pageGeneration: Record<string, string> = {
  'jeep-wrangler-jl-2018': 'wrangler-jl',
  'jeep-grand-cherokee-wk2-2010-2012': 'grand-cherokee-wk2',
  'jeep-grand-cherokee-wk2-2013-2015': 'grand-cherokee-wk2',
  'jeep-grand-cherokee-wk2-2016-2018': 'grand-cherokee-wk2',
  'jeep-compass-mp-2017-2018': 'compass-mp',
}

function text(value: string) {
  return value
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim()
}

function partNumbers(value: string) {
  return [...value.toUpperCase().matchAll(/\b(?=[A-Z]*\d)[A-Z0-9]{5,}\b/g)].map((item) => item[0])
}

function rubles(value: string) {
  const digits = value.replace(/[^\d]/g, '')
  return digits ? Number(digits) : null
}

function plainText(value: string) {
  return {
    root: {
      type: 'root',
      children: [
        {
          type: 'paragraph',
          children: [{ type: 'text', detail: 0, format: 0, mode: 'normal', style: '', text: value, version: 1 }],
          direction: 'ltr',
          format: '',
          indent: 0,
          textFormat: 0,
          version: 1,
        },
      ],
      direction: 'ltr',
      format: '',
      indent: 0,
      version: 1,
    },
  }
}

function faqsFrom(html: string) {
  const start = html.indexOf('id="comments"')
  if (start < 0) return []
  const slice = html.slice(start)
  return [...slice.matchAll(/<div class="comment comment-published">([\s\S]*?)<div class="links">/g)]
    .map((item) => ({
      question: text((item[1].match(/<h3[\s\S]*?<\/h3>/) || [])[0] || ''),
      answer: text((item[1].match(/<div class="content">([\s\S]*?)<\/div>/) || [])[1] || ''),
    }))
    .filter((item) => item.question.length > 12 && item.answer.length > 40)
    .slice(0, 8)
}

async function downloadImage(url: string, directory: string) {
  const original = url.replace('/imagecache/preview_800x615/', '/')
  let response = await fetch(original)
  let used = original
  if (!response.ok || !response.headers.get('content-type')?.startsWith('image/')) {
    response = await fetch(url)
    used = url
  }
  if (!response.ok || !response.headers.get('content-type')?.startsWith('image/')) {
    return null
  }
  const filename = decodeURIComponent(used.split('/').pop() || 'image.jpg').replace(/[^\w.\-]+/g, '-')
  const filePath = path.join(directory, `${Date.now()}-${filename}`)
  await writeFile(filePath, Buffer.from(await response.arrayBuffer()))
  return { filePath, filename, source: used, cached: used.includes('/imagecache/') }
}

async function categoryId(payload: Payload, href: string, title: string, cache: Map<string, number>) {
  const segments = href.split('/').filter(Boolean)
  const slug = segments[segments.length - 1]
  if (!slug || slug === 'katalog') return null
  const cached = cache.get(slug)
  if (cached) return cached
  const existing = await payload.find({
    collection: 'categories',
    depth: 0,
    limit: 1,
    where: { slug: { equals: slug } },
  })
  if (existing.docs[0]) {
    cache.set(slug, existing.docs[0].id)
    return existing.docs[0].id
  }
  const parentSlug = segments.length > 2 ? segments[segments.length - 2] : null
  const parent = parentSlug ? cache.get(parentSlug) : undefined
  const created = await payload.create({
    collection: 'categories',
    depth: 0,
    data: {
      generateSlug: false,
      parent: parent || undefined,
      slug,
      title,
    },
  })
  cache.set(slug, created.id)
  return created.id
}

async function main() {
  const payload = await getPayload({ config })
  const directory = path.join(tmpdir(), 'jeep-legacy-products')
  await mkdir(directory, { recursive: true })
  const categoryCache = new Map<string, number>()
  const categories = await payload.find({
    collection: 'categories',
    depth: 0,
    limit: 500,
    pagination: false,
  })
  for (const category of categories.docs) {
    if (category.slug) categoryCache.set(category.slug, category.id)
  }

  const report: Array<Record<string, unknown>> = []
  try {
    for (const source of legacyProducts) {
      if (source.status !== 200 || !source.sku) {
        report.push({ path: source.path, status: source.status, skipped: true })
        continue
      }
      const page = await fetch(`https://jeep-part.ru${source.path}`)
      const html = await page.text()
      const oemNumbers = partNumbers(source.oem)
      const makerNumbers = partNumbers(source.manufacturer)
      const oem = oemNumbers[0] || ''
      const manufacturer = makerNumbers[0] || ''
      const crosses = [...new Set([...makerNumbers.slice(1), ...oemNumbers.slice(1)])].filter(
        (number) => number !== oem && number !== manufacturer,
      )
      const pageSlugs = source.models.map((model) => model.href.split('/').pop() || '').filter(Boolean)
      const years = [...new Set(pageSlugs.flatMap((slug) => pageYears[slug] || []))]
      if (source.sku === '6179') years.push(2021)
      const generationSlug = pageGeneration[pageSlugs[0] || '']
      const generation = generationSlug
        ? (
            await payload.find({
              collection: 'vehicle-generations',
              depth: 0,
              limit: 1,
              where: { slug: { equals: generationSlug } },
            })
          ).docs[0]
        : null
      const yearDocs = years.length
        ? await payload.find({
            collection: 'vehicle-years',
            depth: 0,
            limit: 50,
            where: { year: { in: years } },
          })
        : { docs: [] }
      const modelPages = pageSlugs.length
        ? await payload.find({
            collection: 'vehicle-models',
            depth: 0,
            limit: 10,
            where: { slug: { in: pageSlugs } },
          })
        : { docs: [] }
      const categoryIds: number[] = []
      for (const link of [...source.categories, ...source.subcategories]) {
        const id = await categoryId(payload, link.href, link.text, categoryCache)
        if (id && !categoryIds.includes(id)) categoryIds.push(id)
      }
      const trim =
        source.sku === '6165'
          ? (
              await payload.find({
                collection: 'vehicle-trims',
                depth: 0,
                limit: 1,
                where: { slug: { equals: 'sport' } },
              })
            ).docs[0]
          : null
      const engineId = await engineFor(payload, source.sku, generation?.id)
      const existing = await payload.find({
        collection: 'products',
        depth: 0,
        draft: true,
        limit: 1,
        where: { catalogPath: { equals: source.path } },
      })
      const currentGallery = existing.docs[0]?.gallery || []
      const media = currentGallery.flatMap((item) => {
        if (!item || typeof item !== 'object' || !('image' in item)) return []
        return typeof item.image === 'number' ? [item.image] : []
      })
      const imageNotes: Array<Record<string, string | number | boolean>> = media.length
        ? [{ reused: media.length }]
        : []
      if (media.length === 0) {
        for (const imageUrl of source.images.filter((item) => item.startsWith('http'))) {
          const file = await downloadImage(imageUrl, directory)
          if (!file) {
            imageNotes.push({ url: imageUrl, missing: true })
            continue
          }
          const created = await payload.create({
            collection: 'media',
            data: { alt: source.h1 },
            filePath: file.filePath,
          })
          media.push(created.id)
          imageNotes.push({ file: file.filename, source: file.source, cached: file.cached })
        }
      }
      const data = {
        _status: 'published' as const,
        catalogPath: source.path,
        categories: categoryIds,
        compatibleVehicleModels: modelPages.docs.map((item) => item.id),
        crossReferenceNumbers: crosses.map((number) => ({ number })),
        enableVariants: false,
        faq: faqsFrom(html),
        fitmentSelection: generation
          ? {
              active: true,
              bodyStyles: [],
              engines: engineId ? [engineId] : [],
              generations: [generation.id],
              models: [typeof generation.model === 'number' ? generation.model : generation.model.id],
              trims: trim ? [trim.id] : [],
              years: yearDocs.docs.map((item) => item.id),
            }
          : undefined,
        gallery: media.map((image) => ({ image })),
        generateSlug: false,
        inventory: null,
        leadTime: '0 дн.',
        longTitle: source.title,
        manufacturerPartNumber: manufacturer,
        meta: {
          description: source.meta || source.h1,
          image: media[0],
          title: source.title,
        },
        oemNumber: oem,
        priceInRUB: rubles(source.price),
        shopArticle: source.sku,
        slug: source.path.split('/').pop(),
        title: source.h1,
        ...(source.meta ? { description: plainText(source.meta) } : {}),
      }
      const saved = existing.docs[0]
        ? await payload.update({
            collection: 'products',
            id: existing.docs[0].id,
            data: data as never,
            draft: false,
          })
        : await payload.create({ collection: 'products', data: data as never, draft: false })
      const savedProduct = saved as { fitments?: unknown[] }
      report.push({
        fitments: Array.isArray(savedProduct.fitments) ? savedProduct.fitments.length : 0,
        images: imageNotes,
        pages: pageSlugs,
        path: source.path,
        sku: source.sku,
        years,
      })
    }
    report.push({ deletedYears: await unusedYears(payload) })
    console.log(JSON.stringify(report, null, 2))
  } finally {
    await payload.destroy()
  }
}

async function engineFor(payload: Payload, sku: string, generationId?: number) {
  const spec =
    sku === '6206'
      ? { slug: '6-4', title: '6.4', displacement: '6.4', fuel: undefined, note: 'На странице указано только 6.4.' }
      : sku === '6167'
        ? { slug: '3-0-crd', title: '3.0 CRD', displacement: '3.0', fuel: 'diesel' as const, note: 'На странице указано 3.0 CRD.' }
        : null
  if (!spec || !generationId) return null
  const existing = await payload.find({
    collection: 'engine-types',
    depth: 0,
    limit: 1,
    where: { slug: { equals: spec.slug } },
  })
  if (existing.docs[0]) return existing.docs[0].id
  const created = await payload.create({
    collection: 'engine-types',
    data: {
      description: spec.note,
      displacement: spec.displacement,
      ...(spec.fuel ? { fuel: spec.fuel } : {}),
      generateSlug: false,
      generations: [generationId],
      published: true,
      slug: spec.slug,
      title: spec.title,
    },
  })
  return created.id
}

async function unusedYears(payload: Payload) {
  const [years, generations] = await Promise.all([
    payload.find({ collection: 'vehicle-years', depth: 0, limit: 100, pagination: false }),
    payload.find({ collection: 'vehicle-generations', depth: 0, limit: 100, pagination: false }),
  ])
  const deleted: number[] = []
  for (const year of years.docs) {
    if (typeof year.year !== 'number') continue
    const covered = generations.docs.some(
      (generation) =>
        year.year >= generation.yearFrom &&
        (generation.yearTo == null || year.year <= generation.yearTo),
    )
    if (covered) continue
    const [fitments, pages] = await Promise.all([
      payload.find({ collection: 'vehicle-fitments', depth: 0, limit: 1, where: { year: { equals: year.id } } }),
      payload.find({ collection: 'vehicle-models', depth: 0, limit: 1, where: { years: { contains: year.id } } }),
    ])
    if (fitments.docs.length || pages.docs.length) continue
    await payload.delete({ collection: 'vehicle-years', id: year.id })
    deleted.push(year.year)
  }
  return deleted
}

console.log('legacy import start')
await main()

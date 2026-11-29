import configPromise from '@payload-config'
import { getPayload } from 'payload'

import type { CatalogProduct, FitmentData, FitmentStock } from '@/components/storefront/catalog'
import type { Product, VehicleGeneration, VehicleModelFamily } from '@/payload-types'
import { describeFitments } from '@/utilities/fitment-display'
import { productHref } from '@/utilities/product-href'

function numericIds(value: unknown): number[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((item) => {
    if (typeof item === 'number') return [item]
    if (item && typeof item === 'object' && 'id' in item && typeof item.id === 'number') {
      return [item.id]
    }
    return []
  })
}

function imageUrl(product: Product): string | null {
  const image = product.gallery?.[0]?.image
  if (!image || typeof image === 'number') return null
  return image.url || null
}

function toProduct(product: Product): CatalogProduct {
  const compatibility = describeFitments(product.fitments)
  return {
    id: product.id,
    title: product.title,
    slug: product.slug,
    href: productHref(product),
    price: typeof product.priceInUSD === 'number' ? product.priceInUSD : null,
    priceRub: typeof product.priceInRUB === 'number' ? product.priceInRUB : null,
    compareAt: typeof product.compareAtPriceInUSD === 'number' ? product.compareAtPriceInUSD : null,
    imageUrl: imageUrl(product),
    shopArticle: product.shopArticle || null,
    oemNumber: product.oemNumber || null,
    manufacturerPartNumber: product.manufacturerPartNumber || null,
    crossNumbers: (product.crossReferenceNumbers || []).flatMap((item) =>
      item.number ? [item.number] : [],
    ),
    inventory: typeof product.inventory === 'number' ? product.inventory : null,
    modelIds: numericIds(product.compatibleVehicleModels),
    fitmentGenerationIds: compatibility.generationIds,
    fitmentYears: compatibility.years,
    fitmentLabel: compatibility.label,
    fitmentNotes: compatibility.restrictions,
  }
}

export async function loadStorefrontCatalog(): Promise<{
  fitment: FitmentData
  products: CatalogProduct[]
}> {
  const payload = await getPayload({ config: configPromise })
  const [products, years, families, generationDocs] = await Promise.all([
    payload.find({
      collection: 'products',
      depth: 2,
      limit: 200,
      pagination: false,
      sort: '-createdAt',
      where: { _status: { equals: 'published' } },
    }),
    payload.find({
      collection: 'vehicle-years',
      depth: 0,
      limit: 200,
      pagination: false,
      sort: 'year',
    }),
    payload.find({
      collection: 'vehicle-model-families',
      depth: 0,
      limit: 50,
      pagination: false,
      sort: 'displayOrder',
    }),
    payload.find({
      collection: 'vehicle-generations',
      depth: 1,
      limit: 200,
      pagination: false,
      sort: 'title',
      where: { active: { equals: true } },
    }),
  ])

  const familySlug = new Map(families.docs.map((family) => [family.id, family.slug || '']))
  const generations = generationDocs.docs.flatMap((generation: VehicleGeneration) => {
    const family = typeof generation.model === 'object' ? generation.model : null
    const familyId = family?.id ?? (typeof generation.model === 'number' ? generation.model : null)
    if (!generation.code || familyId == null || generation.yearFrom == null || generation.yearTo == null) {
      return []
    }
    return [
      {
        id: generation.id,
        title: generation.title,
        familyId,
        familyTitle: family?.title || '',
        familySlug: family?.slug || familySlug.get(familyId) || '',
        generation: generation.code,
        yearFrom: generation.yearFrom,
        yearTo: generation.yearTo,
        ongoing: Boolean(generation.ongoing),
        href: '',
      },
    ]
  })
  const coveredYears = new Set<number>()
  for (const generation of generations) {
    if (generation.yearFrom == null || generation.yearTo == null) continue
    for (let year = generation.yearFrom; year <= generation.yearTo; year += 1) coveredYears.add(year)
  }
  const stocked = stockedFitments(products.docs, generations)
  const stockedYears = [...new Set(stocked.map((item) => item.year))].sort((left, right) => right - left)
  const dictionaryYears = years.docs
    .flatMap((item) => (typeof item.year === 'number' && coveredYears.has(item.year) ? [item.year] : []))
    .sort((left, right) => right - left)

  return {
    products: products.docs.map((product) => toProduct(product)),
    fitment: {
      years: stockedYears.length > 0 ? stockedYears : dictionaryYears,
      families: families.docs.map((family: VehicleModelFamily) => ({
        id: family.id,
        title: family.title,
      })),
      generations,
      stocked,
    },
  }
}

function stockedFitments(products: Product[], generations: FitmentData['generations']): FitmentStock[] {
  const familyByGeneration = new Map(
    generations.flatMap((generation) => (generation.familyId == null ? [] : [[generation.id, generation.familyId]])),
  )
  const seen = new Set<string>()
  const stocked: FitmentStock[] = []

  for (const product of products) {
    for (const fitment of product.fitments || []) {
      if (!fitment || typeof fitment !== 'object') continue
      const generation = fitment.generation
      const year = fitment.year
      const generationId = typeof generation === 'number' ? generation : generation?.id
      const yearNumber = year && typeof year === 'object' ? year.year : null
      const familyId = typeof generationId === 'number' ? familyByGeneration.get(generationId) : undefined
      if (typeof generationId !== 'number' || familyId == null || typeof yearNumber !== 'number') continue
      const key = `${generationId}:${yearNumber}`
      if (seen.has(key)) continue
      seen.add(key)
      stocked.push({ generationId, familyId, year: yearNumber })
    }
  }

  return stocked
}

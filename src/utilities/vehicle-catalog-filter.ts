import type { Payload } from 'payload'

import type { VehicleBodyStyle, VehicleGeneration, VehicleTrim } from '@/payload-types'

export type VehicleCatalogContext = {
  bodySlug?: string
  bodies: VehicleBodyStyle[]
  fitmentIds: number[]
  generationCode: string
  generationTitle: string
  modelSlug: string
  modelTitle: string
  found: boolean
  query: string
  resolved: boolean
  trims: VehicleTrim[]
  trimSlug?: string
  year: number
}

export async function resolveVehicleCatalog(
  payload: Payload,
  input: {
    body?: string
    generation?: string
    model?: string
    trim?: string
    year?: string
  },
): Promise<VehicleCatalogContext | null> {
  const year = Number(input.year)
  const generationCode = input.generation?.trim().toUpperCase()
  if (!input.model || !generationCode || !Number.isInteger(year)) return null

  const [families, yearDocs] = await Promise.all([
    payload.find({
      collection: 'vehicle-model-families',
      depth: 0,
      limit: 1,
      where: { slug: { equals: input.model } },
    }),
    payload.find({
      collection: 'vehicle-years',
      depth: 0,
      limit: 1,
      where: { year: { equals: year } },
    }),
  ])
  const family = families.docs[0]
  const yearDoc = yearDocs.docs[0]
  if (!family || !yearDoc) return emptyContext(input.model, generationCode, year)

  const generations = await payload.find({
    collection: 'vehicle-generations',
    depth: 0,
    limit: 5,
    where: {
      and: [{ code: { equals: generationCode } }, { model: { equals: family.id } }],
    },
  })
  const generation = generations.docs[0] as VehicleGeneration | undefined
  if (!generation) return emptyContext(family.title, generationCode, year, family.slug || input.model)
  if (year < generation.yearFrom) return emptyContext(family.title, generationCode, year, family.slug || input.model)
  if (typeof generation.yearTo === 'number' && year > generation.yearTo) {
    return emptyContext(family.title, generationCode, year, family.slug || input.model)
  }

  const fitments = await payload.find({
    collection: 'vehicle-fitments',
    depth: 1,
    limit: 200,
    pagination: false,
    where: {
      and: [
        { generation: { equals: generation.id } },
        { year: { equals: yearDoc.id } },
        { status: { equals: 'verified' } },
      ],
    },
  })

  const [bodies, trims] = await Promise.all([
    payload.find({
      collection: 'vehicle-body-styles',
      depth: 0,
      limit: 20,
      where: { generations: { contains: generation.id } },
    }),
    payload.find({
      collection: 'vehicle-trims',
      depth: 0,
      limit: 20,
      where: { generations: { contains: generation.id } },
    }),
  ])
  const visibleTrims = trims.docs.filter((trim) => {
    if (typeof trim.yearFrom === 'number' && year < trim.yearFrom) return false
    if (typeof trim.yearTo === 'number' && year > trim.yearTo) return false
    return true
  })

  const selectedBody = input.body
    ? bodies.docs.find((body) => body.slug === input.body)
    : undefined
  const selectedTrim = input.trim
    ? visibleTrims.find((trim) => trim.slug === input.trim)
    : undefined

  const fitmentIds = fitments.docs.flatMap((fitment) => {
    const bodyId = relationNumber(fitment.bodyStyle)
    const trimId = relationNumber(fitment.trim)
    if (selectedBody && bodyId && bodyId !== selectedBody.id) return []
    if (selectedTrim && trimId && trimId !== selectedTrim.id) return []
    return [fitment.id]
  })

  const params = new URLSearchParams({
    generation: generation.code,
    model: family.slug || input.model,
    year: String(year),
  })
  if (selectedBody?.slug) params.set('body', selectedBody.slug)
  if (selectedTrim?.slug) params.set('trim', selectedTrim.slug)

  return {
    bodySlug: selectedBody?.slug || undefined,
    bodies: bodies.docs,
    fitmentIds,
    found: true,
    generationCode: generation.code,
    generationTitle: generation.title,
    modelSlug: family.slug || input.model,
    modelTitle: family.title,
    query: params.toString(),
    resolved: fitmentIds.length > 0,
    trims: visibleTrims,
    trimSlug: selectedTrim?.slug || undefined,
    year,
  }
}

function relationNumber(value: unknown): number | null {
  if (typeof value === 'number') return value
  if (value && typeof value === 'object' && 'id' in value && typeof value.id === 'number') return value.id
  return null
}

function emptyContext(model: string, generation: string, year: number, modelSlug = model): VehicleCatalogContext {
  const params = new URLSearchParams({ generation, model: modelSlug, year: String(year) })
  return {
    bodies: [],
    fitmentIds: [],
    found: false,
    generationCode: generation,
    generationTitle: generation,
    modelSlug,
    modelTitle: model,
    query: params.toString(),
    resolved: false,
    trims: [],
    year,
  }
}

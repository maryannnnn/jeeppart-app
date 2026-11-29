import { APIError, type CollectionBeforeChangeHook, type PayloadRequest } from 'payload'

import { relationId } from '@/collections/hooks/validateCategoryParent'

type RelationValue = number | string | { id?: number | string | null } | null | undefined

function numericId(value: number | string | null | undefined): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string' && /^\d+$/.test(value)) return Number(value)
  return null
}

function ids(value: unknown): Array<number | string> {
  if (!Array.isArray(value)) return []
  return value
    .map((item) => relationId(item as RelationValue))
    .filter((item): item is number | string => item != null)
}

async function findFitment(
  req: PayloadRequest,
  key: string,
) {
  const existing = await req.payload.find({
    collection: 'vehicle-fitments',
    depth: 0,
    limit: 1,
    req,
    where: { key: { equals: key } },
  })
  return existing.docs[0] || null
}

export const syncProductFitments: CollectionBeforeChangeHook = async ({ data, req }) => {
  if (!data?.fitmentSelection?.active) return data

  const selection = data.fitmentSelection
  const yearIds = ids(selection.years)
  const modelIds = ids(selection.models)
  const generationIds = ids(selection.generations)
  const bodyIds = ids(selection.bodyStyles)
  const trimIds = ids(selection.trims)
  const engineIds = ids(selection.engines)

  if (yearIds.length === 0 || modelIds.length === 0 || generationIds.length === 0) {
    throw new APIError('Для совместимости выберите хотя бы один год, одну модель и одно поколение.', 400)
  }

  const years = await Promise.all(
    yearIds.map((id) => req.payload.findByID({ collection: 'vehicle-years', depth: 0, id, req })),
  )
  const generations = await Promise.all(
    generationIds.map((id) =>
      req.payload.findByID({ collection: 'vehicle-generations', depth: 0, id, req }),
    ),
  )
  const selectedModels = new Set(modelIds.map(String))
  const fitmentIds: Array<number | string> = []
  const matchedGenerationIds = new Set<string>()

  for (const generation of generations) {
    const modelId = relationId(generation.model)
    if (modelId == null || !selectedModels.has(String(modelId))) {
      throw new APIError(`Поколение ${generation.code} не относится к выбранным моделям.`, 400)
    }

    const bodies = bodyIds.length ? bodyIds : [null]
    const trims = trimIds.length ? trimIds : [null]
    const engines = engineIds.length ? engineIds : [null]
    const allowedBodies = new Set((await bodyIdsFor(req, generation.id)).map(String))
    const allowedTrims = new Set((await trimIdsFor(req, generation.id)).map(String))
    const allowedEngines = new Set((await engineIdsFor(req, generation.id)).map(String))

    for (const bodyId of bodies) {
      if (bodyId != null && !allowedBodies.has(String(bodyId))) {
        throw new APIError(`Выбранный кузов не относится к поколению ${generation.code}.`, 400)
      }
    }
    for (const trimId of trims) {
      if (trimId != null && !allowedTrims.has(String(trimId))) {
        throw new APIError(`Выбранная комплектация не относится к поколению ${generation.code}.`, 400)
      }
    }
    for (const engineId of engines) {
      if (engineId != null && !allowedEngines.has(String(engineId))) {
        throw new APIError(`Выбранный двигатель не относится к поколению ${generation.code}.`, 400)
      }
    }

    for (const year of years) {
      if (typeof year.year !== 'number') continue
      if (year.year < generation.yearFrom) continue
      if (typeof generation.yearTo === 'number' && year.year > generation.yearTo) continue

      const base = await findFitment(
        req,
        ['fit', modelId, generation.id, year.id, 'any-body', 'any-trim', 'any-engine'].join(':'),
      )
      if (!base || base.status === 'needs-review') {
        continue
      }

      matchedGenerationIds.add(String(generation.id))
      for (const bodyId of bodies) {
        for (const trimId of trims) {
          for (const engineId of engines) {
            if (bodyId == null && trimId == null && engineId == null) {
              fitmentIds.push(base.id)
              continue
            }
            if (trimId != null) {
              const trim = await req.payload.findByID({ collection: 'vehicle-trims', depth: 0, id: trimId, req })
              if (typeof trim.yearFrom === 'number' && year.year < trim.yearFrom) continue
              if (typeof trim.yearTo === 'number' && year.year > trim.yearTo) continue
            }
            const key = [
              'fit',
              modelId,
              generation.id,
              year.id,
              bodyId ?? 'any-body',
              trimId ?? 'any-trim',
              engineId ?? 'any-engine',
            ].join(':')
            const found = await findFitment(req, key)
            if (found) {
              fitmentIds.push(found.id)
              continue
            }
            const makeId = numericId(relationId(generation.make))
            const modelNumber = numericId(modelId)
            if (makeId == null || modelNumber == null) {
              throw new APIError(`У поколения ${generation.code} нет числовой связи с маркой и моделью.`, 400)
            }
            const created = await req.payload.create({
              collection: 'vehicle-fitments',
              depth: 0,
              req,
              data: {
                bodyStyle: numericId(bodyId),
                engine: numericId(engineId),
                generation: generation.id,
                key,
                label: `${generation.code} ${year.year}`,
                make: makeId,
                model: modelNumber,
                status: 'verified',
                trim: numericId(trimId),
                year: year.id,
              },
            })
            fitmentIds.push(created.id)
          }
        }
      }
    }
  }

  if (fitmentIds.length === 0) {
    throw new APIError('Среди выбранных годов, моделей и поколений нет проверенного сочетания.', 400)
  }

  data.fitmentSelection.generations = generations
    .filter((generation) => matchedGenerationIds.has(String(generation.id)))
    .map((generation) => generation.id)
  data.fitments = [...new Set(fitmentIds.map(String))].map((id) => Number(id) || id)

  const existingPages = ids(data.compatibleVehicleModels)
  data.compatibleVehicleModels = [...new Set(existingPages.map(String))].map((id) => Number(id))

  return data
}

async function bodyIdsFor(req: PayloadRequest, generationId: number | string) {
  const result = await req.payload.find({
    collection: 'vehicle-body-styles',
    depth: 0,
    limit: 50,
    pagination: false,
    req,
    where: { generations: { contains: generationId } },
  })
  return result.docs.map((doc) => doc.id)
}

async function trimIdsFor(req: PayloadRequest, generationId: number | string) {
  const result = await req.payload.find({
    collection: 'vehicle-trims',
    depth: 0,
    limit: 50,
    pagination: false,
    req,
    where: { generations: { contains: generationId } },
  })
  return result.docs.map((doc) => doc.id)
}

async function engineIdsFor(req: PayloadRequest, generationId: number | string) {
  const result = await req.payload.find({
    collection: 'engine-types',
    depth: 0,
    limit: 50,
    pagination: false,
    req,
    where: { generations: { contains: generationId } },
  })
  return result.docs.map((doc) => doc.id)
}

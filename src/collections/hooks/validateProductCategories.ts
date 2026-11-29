import { APIError, type CollectionBeforeChangeHook } from 'payload'

import { relationId } from '@/collections/hooks/validateCategoryParent'

type RelationValue = number | string | { id?: number | string | null } | null | undefined

export const validateProductCategories: CollectionBeforeChangeHook = async ({ data, req }) => {
  if (!data || !Array.isArray(data.categories)) return data

  const ids = data.categories
    .map((item: RelationValue) => relationId(item))
    .filter((item): item is number | string => item != null)

  if (ids.length === 0) return data

  const selected = new Set(ids.map((id) => String(id)))

  for (const id of ids) {
    const category = await req.payload.findByID({
      collection: 'categories',
      depth: 0,
      id,
      req,
    })

    let parent = relationId(category.parent as RelationValue)
    if (!parent) continue

    const seen = new Set<string>()
    let belongsToSelectedCategory = false

    while (parent) {
      const key = String(parent)
      if (seen.has(key)) {
        throw new APIError('Обнаружена циклическая связь категорий.', 400)
      }
      seen.add(key)
      if (selected.has(key)) {
        belongsToSelectedCategory = true
        break
      }

      const ancestor = await req.payload.findByID({
        collection: 'categories',
        depth: 0,
        id: parent,
        req,
      })
      parent = relationId(ancestor.parent as RelationValue)
    }

    if (!belongsToSelectedCategory) {
      throw new APIError(
        `Подкатегория «${category.title}» не входит ни в одну из выбранных категорий.`,
        400,
      )
    }
  }

  return data
}

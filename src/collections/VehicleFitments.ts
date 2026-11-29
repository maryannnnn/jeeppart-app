import type { CollectionConfig } from 'payload'
import { APIError } from 'payload'

import { adminOnly } from '@/access/adminOnly'
import { relationId } from '@/collections/hooks/validateCategoryParent'

export const VehicleFitments: CollectionConfig = {
  slug: 'vehicle-fitments',
  labels: {
    singular: 'Допустимое сочетание',
    plural: 'Допустимые сочетания',
  },
  access: {
    create: adminOnly,
    delete: adminOnly,
    read: () => true,
    update: adminOnly,
  },
  admin: {
    useAsTitle: 'label',
    group: 'Content',
    defaultColumns: ['label', 'status', 'key'],
    description:
      'Реальная комбинация марки, модели, поколения и года. Кузов, комплектация и двигатель необязательны. Публичные страницы не создаются.',
  },
  hooks: {
    beforeChange: [
      async ({ data, originalDoc, req }) => {
        if (!data) return data
        const generationId = relationId(data.generation ?? originalDoc?.generation)
        const yearId = relationId(data.year ?? originalDoc?.year)
        if (generationId == null || yearId == null) {
          throw new APIError('Сочетание должно содержать поколение и год.', 400)
        }

        const [generation, year] = await Promise.all([
          req.payload.findByID({ collection: 'vehicle-generations', depth: 0, id: generationId, req }),
          req.payload.findByID({ collection: 'vehicle-years', depth: 0, id: yearId, req }),
        ])
        const modelYear = year.year
        if (typeof modelYear !== 'number' || modelYear < generation.yearFrom) {
          throw new APIError('Год не входит в диапазон выбранного поколения.', 400)
        }
        if (typeof generation.yearTo === 'number' && modelYear > generation.yearTo) {
          throw new APIError('Год не входит в диапазон выбранного поколения.', 400)
        }

        const makeId = relationId(data.make) ?? relationId(generation.make)
        const modelId = relationId(data.model) ?? relationId(generation.model)
        data.make = makeId
        data.model = modelId
        const bodyId = relationId(data.bodyStyle)
        const trimId = relationId(data.trim)
        const engineId = relationId(data.engine)
        const key = [
          'fit',
          modelId,
          generationId,
          yearId,
          bodyId ?? 'any-body',
          trimId ?? 'any-trim',
          engineId ?? 'any-engine',
        ].join(':')
        data.key = key

        data.label = data.label || `${generation.code} ${modelYear}`

        const existing = await req.payload.find({
          collection: 'vehicle-fitments',
          depth: 0,
          limit: 1,
          req,
          where: { key: { equals: key } },
        })
        const currentId = originalDoc?.id
        if (existing.docs[0] && String(existing.docs[0].id) !== String(currentId ?? '')) {
          throw new APIError('Такое сочетание уже есть.', 400)
        }
        return data
      },
    ],
  },
  fields: [
    { name: 'label', type: 'text', label: 'Подпись', required: true },
    { name: 'key', type: 'text', label: 'Ключ', required: true, unique: true, admin: { readOnly: true } },
    {
      name: 'make',
      type: 'relationship',
      relationTo: 'vehicle-makes',
      label: 'Марка',
      required: true,
    },
    {
      name: 'model',
      type: 'relationship',
      relationTo: 'vehicle-model-families',
      label: 'Модель',
      required: true,
    },
    {
      name: 'generation',
      type: 'relationship',
      relationTo: 'vehicle-generations',
      label: 'Поколение',
      required: true,
    },
    {
      name: 'year',
      type: 'relationship',
      relationTo: 'vehicle-years',
      label: 'Год',
      required: true,
    },
    {
      name: 'bodyStyle',
      type: 'relationship',
      relationTo: 'vehicle-body-styles',
      label: 'Кузов',
      required: false,
    },
    {
      name: 'trim',
      type: 'relationship',
      relationTo: 'vehicle-trims',
      label: 'Комплектация',
      required: false,
    },
    {
      name: 'engine',
      type: 'relationship',
      relationTo: 'engine-types',
      label: 'Двигатель',
      required: false,
    },
    {
      name: 'status',
      type: 'select',
      label: 'Статус',
      required: true,
      defaultValue: 'verified',
      options: [
        { label: 'Проверено', value: 'verified' },
        { label: 'Нужна проверка', value: 'needs-review' },
      ],
    },
  ],
}

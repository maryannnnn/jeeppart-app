import { slugField } from 'payload'
import type { CollectionConfig } from 'payload'

import { adminOnly } from '@/access/adminOnly'

export const VehicleGenerations: CollectionConfig = {
  slug: 'vehicle-generations',
  labels: {
    singular: 'Поколение',
    plural: 'Поколения',
  },
  access: {
    create: adminOnly,
    delete: adminOnly,
    read: () => true,
    update: adminOnly,
  },
  admin: {
    useAsTitle: 'title',
    group: 'Content',
    defaultColumns: ['title', 'model', 'yearFrom', 'yearTo', 'active'],
    description:
      'Внутренний справочник поколений. Публичные страницы поколений не создаются: десять страниц моделей остаются в Vehicle Models.',
  },
  defaultSort: 'title',
  fields: [
    { name: 'title', type: 'text', label: 'Название', required: true },
    {
      name: 'code',
      type: 'text',
      label: 'Код поколения',
      required: true,
      admin: { description: 'Заводской код, например JK, JL или WK2. Это не комплектация.' },
    },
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
    { name: 'yearFrom', type: 'number', label: 'Model year от', required: true, min: 1900, max: 2100 },
    {
      name: 'yearTo',
      type: 'number',
      label: 'Model year до',
      required: false,
      min: 1900,
      max: 2100,
      admin: { description: 'Последний год, для которого созданы сочетания. Пустое поле не используется в подборе.' },
    },
    {
      name: 'ongoing',
      type: 'checkbox',
      label: 'Выпуск продолжается',
      defaultValue: false,
      admin: { description: 'Год «до» — последний год справочника, а не подтверждённое окончание выпуска.' },
    },
    {
      name: 'active',
      type: 'checkbox',
      label: 'Активно',
      defaultValue: true,
    },
    {
      name: 'sourceNote',
      type: 'textarea',
      label: 'Откуда взяты годы',
      required: false,
    },
    slugField({
      overrides: (field) => {
        const checkbox = field.fields.find((item) => 'name' in item && item.name === 'generateSlug')
        if (checkbox && checkbox.type === 'checkbox') checkbox.defaultValue = false
        return field
      },
    }),
  ],
}

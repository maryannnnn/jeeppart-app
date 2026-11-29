import { slugField } from 'payload'
import type { CollectionConfig } from 'payload'

import { adminOnly } from '@/access/adminOnly'

export const VehicleTrims: CollectionConfig = {
  slug: 'vehicle-trims',
  labels: {
    singular: 'Комплектация',
    plural: 'Комплектации',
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
    defaultColumns: ['title', 'yearFrom', 'yearTo'],
    description:
      'Sport, Sahara и Rubicon — комплектации, а не поколения. Запись доступна только для связанных поколений. Публичная страница не создаётся.',
  },
  fields: [
    { name: 'title', type: 'text', label: 'Название', required: true },
    { name: 'description', type: 'textarea', label: 'Пояснение', required: false },
    {
      name: 'generations',
      type: 'relationship',
      relationTo: 'vehicle-generations',
      hasMany: true,
      label: 'Поколения',
    },
    {
      name: 'yearFrom',
      type: 'number',
      label: 'Model year от',
      required: false,
      min: 1900,
      max: 2100,
    },
    {
      name: 'yearTo',
      type: 'number',
      label: 'Model year до',
      required: false,
      min: 1900,
      max: 2100,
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

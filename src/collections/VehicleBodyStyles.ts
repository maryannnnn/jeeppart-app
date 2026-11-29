import { slugField } from 'payload'
import type { CollectionConfig } from 'payload'

import { adminOnly } from '@/access/adminOnly'

export const VehicleBodyStyles: CollectionConfig = {
  slug: 'vehicle-body-styles',
  labels: {
    singular: 'Тип кузова',
    plural: 'Типы кузова',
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
    defaultColumns: ['title', 'slug'],
    description:
      'Кузов — не поколение и не комплектация. Запись связывается только с теми поколениями, у которых такой кузов есть. Публичная страница не создаётся.',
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
    slugField({
      overrides: (field) => {
        const checkbox = field.fields.find((item) => 'name' in item && item.name === 'generateSlug')
        if (checkbox && checkbox.type === 'checkbox') checkbox.defaultValue = false
        return field
      },
    }),
  ],
}

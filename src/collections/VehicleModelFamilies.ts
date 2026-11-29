import { slugField } from 'payload'
import type { CollectionConfig } from 'payload'

import { adminOnly } from '@/access/adminOnly'

export const VehicleModelFamilies: CollectionConfig = {
  slug: 'vehicle-model-families',
  labels: {
    singular: 'Vehicle Model Family',
    plural: 'Vehicle Model Families',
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
    defaultColumns: ['title', 'make', 'slug', 'displayOrder'],
    description:
      'Основные модели без поколения: Wrangler, Grand Cherokee, Cherokee. Конкретные страницы поколений остаются в Vehicle Models.',
  },
  defaultSort: 'displayOrder',
  fields: [
    { name: 'title', type: 'text', label: 'Title', required: true },
    {
      name: 'make',
      type: 'relationship',
      relationTo: 'vehicle-makes',
      label: 'Vehicle Make',
      required: false,
    },
    { name: 'description', type: 'textarea', label: 'Description', required: false },
    {
      name: 'displayOrder',
      type: 'number',
      label: 'Display Order',
      defaultValue: 0,
      admin: { position: 'sidebar' },
    },
    slugField({
      overrides: (field) => {
        const checkbox = field.fields.find((item) => 'name' in item && item.name === 'generateSlug')
        if (checkbox && checkbox.type === 'checkbox') {
          checkbox.defaultValue = false
          checkbox.admin = {
            ...checkbox.admin,
            description: 'Slug задаётся вручную и не меняет адреса страниц поколений.',
          }
        }
        return field
      },
    }),
  ],
}

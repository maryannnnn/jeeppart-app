import { slugField } from 'payload'
import type { CollectionConfig } from 'payload'

import { adminOnly } from '@/access/adminOnly'

export const EngineTypes: CollectionConfig = {
  slug: 'engine-types',
  labels: {
    singular: 'Engine Type',
    plural: 'Engine Types',
  },
  access: {
    create: adminOnly,
    delete: adminOnly,
    read: ({ req: { user } }) => {
      if (user) return true
      return { published: { equals: true } }
    },
    update: adminOnly,
  },
  admin: {
    useAsTitle: 'title',
    group: 'Content',
    defaultColumns: ['title', 'slug', 'featured', 'displayOrder', 'published'],
    description:
      'Типы двигателей для классификации товаров. Это не технический справочник. Публичный адрес будет задан отдельно.',
  },
  defaultSort: 'displayOrder',
  fields: [
    { name: 'title', type: 'text', label: 'Title', required: true },
    {
      name: 'displacement',
      type: 'text',
      label: 'Объём',
      required: false,
      admin: { description: 'Необязательно. Не заполняется предположительно.' },
    },
    {
      name: 'fuel',
      type: 'select',
      label: 'Топливо',
      required: false,
      options: [
        { label: 'Бензин', value: 'gasoline' },
        { label: 'Дизель', value: 'diesel' },
        { label: 'Гибрид', value: 'hybrid' },
      ],
    },
    {
      name: 'engineCode',
      type: 'text',
      label: 'Обозначение двигателя',
      required: false,
    },
    {
      name: 'generations',
      type: 'relationship',
      relationTo: 'vehicle-generations',
      hasMany: true,
      label: 'Поколения',
      required: false,
      admin: {
        description: 'Двигатель предлагается в товаре только для этих поколений. Пустой список ни к чему не привязывает двигатель.',
      },
    },
    { name: 'description', type: 'textarea', label: 'Description', required: false },
    { name: 'longTitle', type: 'text', label: 'Long Title', required: false },
    {
      name: 'mainImage',
      type: 'upload',
      label: 'Main Image',
      relationTo: 'media',
      required: false,
    },
    {
      name: 'displayOrder',
      type: 'number',
      label: 'Display Order',
      defaultValue: 0,
      admin: { position: 'sidebar' },
    },
    {
      name: 'featured',
      type: 'checkbox',
      label: 'Featured',
      defaultValue: false,
      admin: { position: 'sidebar' },
    },
    {
      name: 'published',
      type: 'checkbox',
      label: 'Published',
      defaultValue: true,
      admin: { position: 'sidebar' },
    },
    slugField({
      overrides: (field) => {
        const checkbox = field.fields.find((item) => 'name' in item && item.name === 'generateSlug')
        if (checkbox && checkbox.type === 'checkbox') {
          checkbox.defaultValue = false
          checkbox.admin = {
            ...checkbox.admin,
            description: 'Slug редактируется вручную и не меняется при правке названия.',
          }
        }
        const slug = field.fields.find((item) => 'name' in item && item.name === 'slug')
        if (slug && slug.type === 'text') {
          slug.admin = {
            ...slug.admin,
            description:
              'Внутренний идентификатор. Публичный URL не создаётся, точный slug старого сайта можно вписать позже.',
          }
        }
        return field
      },
    }),
    {
      name: 'meta',
      type: 'group',
      label: 'SEO',
      fields: [
        { name: 'title', type: 'text', label: 'SEO Title' },
        { name: 'description', type: 'textarea', label: 'SEO Description' },
      ],
    },
  ],
}

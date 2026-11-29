import { defaultVehicleMake } from '@/collections/hooks/defaultVehicleMake'
import { syncProductFitments } from '@/collections/hooks/syncProductFitments'
import { validateProductCategories } from '@/collections/hooks/validateProductCategories'
import { CallToAction } from '@/blocks/CallToAction/config'
import { Content } from '@/blocks/Content/config'
import { MediaBlock } from '@/blocks/MediaBlock/config'
import { slugField } from 'payload'
import { generatePreviewPath } from '@/utilities/generatePreviewPath'
import { CollectionOverride } from '@payloadcms/plugin-ecommerce/types'
import {
  MetaDescriptionField,
  MetaImageField,
  MetaTitleField,
  OverviewField,
  PreviewField,
} from '@payloadcms/plugin-seo/fields'
import {
  FixedToolbarFeature,
  HeadingFeature,
  HorizontalRuleFeature,
  InlineToolbarFeature,
  lexicalEditor,
} from '@payloadcms/richtext-lexical'
import { DefaultDocumentIDType, Where } from 'payload'

export const ProductsCollection: CollectionOverride = ({ defaultCollection }) => ({
  ...defaultCollection,
  admin: {
    ...defaultCollection?.admin,
    defaultColumns: ['title', 'enableVariants', '_status', 'variants.variants'],
    livePreview: {
      url: ({ data, req }) =>
        generatePreviewPath({
          slug: data?.slug,
          collection: 'products',
          req,
        }),
    },
    preview: (data, { req }) =>
      generatePreviewPath({
        slug: data?.slug as string,
        collection: 'products',
        req,
      }),
    useAsTitle: 'title',
  },
  defaultPopulate: {
    ...defaultCollection?.defaultPopulate,
    title: true,
    longTitle: true,
    catalogPath: true,
    priceInRUB: true,
    slug: true,
    variantOptions: true,
    variants: true,
    enableVariants: true,
    gallery: true,
    priceInUSD: true,
    inventory: true,
    meta: true,
    shopArticle: true,
    oemNumber: true,
    manufacturerPartNumber: true,
  },
  hooks: {
    ...defaultCollection?.hooks,
    beforeChange: [
      ...(defaultCollection?.hooks?.beforeChange ?? []),
      validateProductCategories,
      syncProductFitments,
    ],
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      required: true,
      label: 'Title',
      admin: {
        description: 'Короткое название для карточек, каталога, корзины, поиска и быстрого просмотра.',
      },
    },
    {
      name: 'longTitle',
      type: 'text',
      label: 'Long Title',
      admin: {
        description: 'H1 товарной страницы и HTML Title. Не подставляется в карточки и корзину.',
      },
    },
    {
      name: 'catalogPath',
      type: 'text',
      unique: true,
      index: true,
      label: 'Адрес в каталоге',
      admin: {
        description:
          'Полный путь без домена, как на прежнем сайте. Для перенесённых товаров slug не пересобирается из Long Title.',
      },
    },
    {
      name: 'priceInRUB',
      type: 'number',
      min: 0,
      label: 'Цена, RUB',
      admin: {
        description: 'Цена в рублях с исходной страницы. В долларовое поле не пересчитывается.',
      },
    },
    {
      name: 'leadTime',
      type: 'text',
      label: 'Срок поставки',
      admin: {
        description: 'Как на исходной странице, например «0 дн.». Это не остаток на складе.',
      },
    },
    {
      type: 'tabs',
      tabs: [
        {
          fields: [
            {
              name: 'description',
              type: 'richText',
              editor: lexicalEditor({
                features: ({ rootFeatures }) => {
                  return [
                    ...rootFeatures,
                    HeadingFeature({ enabledHeadingSizes: ['h1', 'h2', 'h3', 'h4'] }),
                    FixedToolbarFeature(),
                    InlineToolbarFeature(),
                    HorizontalRuleFeature(),
                  ]
                },
              }),
              label: false,
              required: false,
            },
            {
              name: 'gallery',
              type: 'array',
              minRows: 1,
              fields: [
                {
                  name: 'image',
                  type: 'upload',
                  relationTo: 'media',
                  required: true,
                },
                {
                  name: 'videoUrl',
                  type: 'text',
                  label: 'Видео',
                  admin: {
                    description: 'Ссылка на видео этого кадра. Пустое поле означает обычную фотографию.',
                  },
                },
                {
                  name: 'variantOption',
                  type: 'relationship',
                  relationTo: 'variantOptions',
                  admin: {
                    condition: (data) => {
                      return data?.enableVariants === true && data?.variantTypes?.length > 0
                    },
                  },
                  filterOptions: ({ data }) => {
                    if (data?.enableVariants && data?.variantTypes?.length) {
                      const variantTypeIDs = data.variantTypes.map((item: any) => {
                        if (typeof item === 'object' && item?.id) {
                          return item.id
                        }
                        return item
                      }) as DefaultDocumentIDType[]

                      if (variantTypeIDs.length === 0)
                        return {
                          variantType: {
                            in: [],
                          },
                        }

                      const query: Where = {
                        variantType: {
                          in: variantTypeIDs,
                        },
                      }

                      return query
                    }

                    return {
                      variantType: {
                        in: [],
                      },
                    }
                  },
                },
              ],
            },

            {
              name: 'layout',
              type: 'blocks',
              blocks: [CallToAction, Content, MediaBlock],
            },
          ],
          label: 'Content',
        },
        {
          label: 'Каталожные номера',
          fields: [
            {
              name: 'shopArticle',
              type: 'text',
              label: 'Артикул магазина',
              index: true,
              admin: {
                description: 'Внутренний номер товара, например 6208. Это не OEM и не номер производителя.',
              },
            },
            {
              name: 'oemNumber',
              type: 'text',
              label: 'Оригинальный номер OEM',
              index: true,
              admin: {
                description: 'Основной оригинальный каталожный номер, например 68638526AA.',
              },
            },
            {
              name: 'manufacturerPartNumber',
              type: 'text',
              label: 'Номер производителя',
              index: true,
              admin: {
                description: 'Отдельный номер производителя. Не подставляется из OEM автоматически.',
              },
            },
            {
              name: 'crossReferenceNumbers',
              type: 'array',
              label: 'Кросс-номера и аналоги',
              labels: {
                singular: 'Номер',
                plural: 'Номера',
              },
              admin: {
                description: 'Каждый аналог хранится отдельно. В поле они стоят тегами в одну строку.',
                components: {
                  Field: '@/components/admin/CrossReferenceNumbersField#CrossReferenceNumbersField',
                },
              },
              fields: [
                {
                  name: 'number',
                  type: 'text',
                  label: 'Номер',
                  required: true,
                },
              ],
            },
          ],
        },
        {
          label: 'Категоризация',
          fields: [
            {
              name: 'categories',
              type: 'relationship',
              hasMany: true,
              relationTo: 'categories',
              label: 'Категории и подкатегории',
              admin: {
                components: {
                  Field: '@/components/admin/ProductCategoriesField#ProductCategoriesField',
                },
              },
            },
          ],
        },
        {
          label: 'Совместимость',
          fields: [
            {
              name: 'fitmentSelection',
              type: 'group',
              label: 'Подбор совместимости',
              admin: {
                components: {
                  Field: '@/components/admin/ProductFitmentField#ProductFitmentField',
                },
              },
              fields: [
                { name: 'active', type: 'checkbox', label: 'Применить выбор', defaultValue: false },
                {
                  name: 'years',
                  type: 'relationship',
                  relationTo: 'vehicle-years',
                  hasMany: true,
                  label: 'Годы',
                },
                {
                  name: 'models',
                  type: 'relationship',
                  relationTo: 'vehicle-model-families',
                  hasMany: true,
                  label: 'Модели',
                },
                {
                  name: 'generations',
                  type: 'relationship',
                  relationTo: 'vehicle-generations',
                  hasMany: true,
                  label: 'Поколения',
                },
                {
                  name: 'bodyStyles',
                  type: 'relationship',
                  relationTo: 'vehicle-body-styles',
                  hasMany: true,
                  label: 'Кузова',
                },
                {
                  name: 'trims',
                  type: 'relationship',
                  relationTo: 'vehicle-trims',
                  hasMany: true,
                  label: 'Комплектации',
                },
                {
                  name: 'engines',
                  type: 'relationship',
                  relationTo: 'engine-types',
                  hasMany: true,
                  label: 'Двигатели',
                },
              ],
            },
            {
              name: 'fitments',
              type: 'relationship',
              relationTo: 'vehicle-fitments',
              hasMany: true,
              label: 'Сохранённые сочетания',
              admin: {
                readOnly: true,
                description:
                  'Заполняется из подбора выше. Пустой кузов, комплектация или двигатель означает отсутствие дополнительного ограничения.',
              },
            },
            {
              name: 'vehicleMake',
              type: 'relationship',
              relationTo: 'vehicle-makes',
              label: 'Марка автомобиля',
              admin: {
                description: 'Основная марка. У нового товара без выбранной марки подставляется Jeep.',
              },
              hooks: {
                beforeChange: [defaultVehicleMake],
              },
            },
            {
              name: 'compatibleVehicleModels',
              type: 'relationship',
              hasMany: true,
              relationTo: 'vehicle-models',
              label: 'Конкретные поколения и варианты',
              admin: {
                sortOptions: 'title',
                description:
                  'Совместимость с поколениями. Годы выпуска берутся из выбранных моделей, отдельная связь товара с годами не создаётся.',
              },
            },
            {
              name: 'engineTypes',
              type: 'relationship',
              relationTo: 'engine-types',
              hasMany: true,
              label: 'Типы двигателей',
              admin: {
                sortOptions: 'title',
                description: 'Одна запчасть может подходить к нескольким типам двигателя.',
              },
            },
          ],
        },
        {
          fields: [
            {
              name: 'compareAtPriceInUSD',
              type: 'number',
              label: 'Старая цена, USD',
              min: 0,
              admin: {
                description: 'Необязательная прежняя цена рядом с текущей ценой товара. Пустое поле не показывается.',
              },
            },
            ...defaultCollection.fields,
            {
              name: 'relatedProducts',
              type: 'relationship',
              filterOptions: ({ id }) => {
                if (id) {
                  return {
                    id: {
                      not_in: [id],
                    },
                  }
                }

                // ID comes back as undefined during seeding so we need to handle that case
                return {
                  id: {
                    exists: true,
                  },
                }
              },
              hasMany: true,
              relationTo: 'products',
            },
          ],
          label: 'Product Details',
        },
        {
          label: 'FAQ',
          fields: [
            {
              name: 'faq',
              type: 'array',
              label: 'Вопросы и ответы',
              labels: {
                singular: 'Вопрос',
                plural: 'Вопросы',
              },
              admin: {
                description: 'Отдельный блок на странице товара. Порядок строк — это порядок показа.',
              },
              fields: [
                { name: 'question', type: 'text', label: 'Вопрос', required: true },
                { name: 'answer', type: 'textarea', label: 'Ответ', required: true },
              ],
            },
          ],
        },
        {
          name: 'meta',
          label: 'SEO',
          fields: [
            OverviewField({
              titlePath: 'meta.title',
              descriptionPath: 'meta.description',
              imagePath: 'meta.image',
            }),
            MetaTitleField({
              hasGenerateFn: true,
            }),
            MetaImageField({
              relationTo: 'media',
            }),

            MetaDescriptionField({}),
            PreviewField({
              // if the `generateUrl` function is configured
              hasGenerateFn: true,

              // field paths to match the target field for data
              titlePath: 'meta.title',
              descriptionPath: 'meta.description',
            }),
          ],
        },
      ],
    },
    slugField(),
  ],
})

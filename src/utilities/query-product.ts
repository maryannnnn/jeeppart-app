import configPromise from '@payload-config'
import { draftMode } from 'next/headers'
import { getPayload } from 'payload'

export async function queryProductBySlug(slug: string) {
  return queryProduct({ slug: { equals: slug } })
}

export async function queryProductByPath(catalogPath: string) {
  return queryProduct({ catalogPath: { equals: catalogPath } })
}

async function queryProduct(whereField: Record<string, { equals: string }>) {
  const { isEnabled: draft } = await draftMode()
  const payload = await getPayload({ config: configPromise })
  const result = await payload.find({
    collection: 'products',
    depth: 3,
    draft,
    limit: 1,
    overrideAccess: draft,
    pagination: false,
    where: {
      and: [whereField, ...(draft ? [] : [{ _status: { equals: 'published' as const } }])],
    },
    populate: {
      variants: {
        title: true,
        priceInUSD: true,
        inventory: true,
        options: true,
      },
    },
  })
  return result.docs[0] || null
}

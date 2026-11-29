'use server'

import configPromise from '@payload-config'
import { getPayload } from 'payload'

import { productHref } from '@/utilities/product-href'

export type CatalogSearchHit = {
  id: number
  title: string
  slug: string
  href: string
  shopArticle: string | null
  oemNumber: string | null
  price: number | null
  priceRub: number | null
}

export async function searchCatalog(
  query: string,
  vehicle?: { generationId: number; year: number },
): Promise<CatalogSearchHit[]> {
  const needle = query.trim()
  if (needle.length < 2) return []

  const payload = await getPayload({ config: configPromise })
  const fitmentIds = vehicle ? await fitmentIdsFor(payload, vehicle) : null
  if (fitmentIds && fitmentIds.length === 0) return []
  const result = await payload.find({
    collection: 'products',
    depth: 0,
    limit: 8,
    pagination: false,
    where: {
      and: [
        { _status: { equals: 'published' } },
        ...(fitmentIds ? [{ fitments: { in: fitmentIds } }] : []),
        {
          or: [
            { title: { like: needle } },
            { shopArticle: { like: needle } },
            { oemNumber: { like: needle } },
            { manufacturerPartNumber: { like: needle } },
            { 'crossReferenceNumbers.number': { like: needle } },
          ],
        },
      ],
    },
  })

  return result.docs.map((product) => ({
    id: product.id,
    title: product.title,
    slug: product.slug,
    href: productHref(product),
    shopArticle: product.shopArticle || null,
    oemNumber: product.oemNumber || null,
    price: typeof product.priceInUSD === 'number' ? product.priceInUSD : null,
    priceRub: typeof product.priceInRUB === 'number' ? product.priceInRUB : null,
  }))
}

async function fitmentIdsFor(
  payload: Awaited<ReturnType<typeof getPayload>>,
  vehicle: { generationId: number; year: number },
) {
  const years = await payload.find({
    collection: 'vehicle-years',
    depth: 0,
    limit: 1,
    where: { year: { equals: vehicle.year } },
  })
  const yearId = years.docs[0]?.id
  if (!yearId) return []
  const fitments = await payload.find({
    collection: 'vehicle-fitments',
    depth: 0,
    limit: 300,
    pagination: false,
    where: {
      and: [
        { generation: { equals: vehicle.generationId } },
        { year: { equals: yearId } },
        { status: { equals: 'verified' } },
      ],
    },
  })
  return fitments.docs.map((fitment) => fitment.id)
}

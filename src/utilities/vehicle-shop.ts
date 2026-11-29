import type { Payload } from 'payload'

import type { CatalogNode } from '@/utilities/catalog'
import { findCategoryTrail, getCategoryTree } from '@/utilities/catalog'
import { describeFitments } from '@/utilities/fitment-display'
import { productHref } from '@/utilities/product-href'
import { resolveVehicleCatalog } from '@/utilities/vehicle-catalog-filter'
import { vehicleCatalogPath } from '@/components/storefront/catalog'
import type { Product } from '@/payload-types'

export type ShopCategory = {
  id: number
  title: string
  href: string
  count: number
  children: ShopCategory[]
}

export type ShopProduct = {
  id: number
  title: string
  href: string
  imageUrl: string | null
  imageAlt: string
  oemNumber: string | null
  priceRub: number | null
  inventory: number | null
  restrictions: string[]
}

export type VehicleShop = {
  basePath: string
  activeId: number | null
  crumbs: Array<{ href?: string; title: string }>
  categories: ShopCategory[]
  heading: string
  productCount: number
  products: ShopProduct[]
  query: string
  sort: string
  vehicle: {
    familyId: number
    familySlug: string
    familyTitle: string
    generationCode: string
    generationId: number
    generationTitle: string
    href: string
    imageAlt: string
    imageUrl: string | null
    year: number
    yearsLabel: string
  }
}

const sorts = new Set(['title', '-createdAt', 'priceInRUB', '-priceInRUB'])

export function allowedVehicleSort(value?: string) {
  return value && sorts.has(value) ? value : 'title'
}

export async function loadVehicleShop(
  payload: Payload,
  input: {
    category?: string[]
    generation: string
    model: string
    q?: string
    sort?: string
    year: string
  },
): Promise<VehicleShop | null> {
  const vehicle = await resolveVehicleCatalog(payload, {
    generation: input.generation,
    model: input.model,
    year: input.year,
  })
  if (!vehicle?.found) return null

  const [families, tree] = await Promise.all([
    payload.find({
      collection: 'vehicle-model-families',
      depth: 0,
      limit: 1,
      where: { slug: { equals: vehicle.modelSlug } },
    }),
    getCategoryTree(),
  ])
  const family = families.docs[0]
  if (!family) return null
  const generations = await payload.find({
    collection: 'vehicle-generations',
    depth: 0,
    limit: 5,
    where: {
      and: [{ code: { equals: vehicle.generationCode } }, { model: { equals: family.id } }],
    },
  })
  const generation = generations.docs[0]
  if (!generation) return null

  const segments = input.category || []
  const trail = segments.length ? findCategoryTrail(tree, segments) : []
  if (segments.length && !trail) return null

  const products = vehicle.fitmentIds.length
    ? await payload.find({
        collection: 'products',
        depth: 2,
        draft: false,
        limit: 500,
        overrideAccess: false,
        pagination: false,
        where: {
          and: [
            { _status: { equals: 'published' } },
            { fitments: { in: vehicle.fitmentIds } },
          ],
        },
      })
    : { docs: [] as Product[] }

  const compatible = products.docs
  const counts = new Map<number, Set<number>>()
  for (const product of compatible) {
    for (const id of categoryIds(product)) {
      const bucket = counts.get(id) || new Set<number>()
      bucket.add(product.id)
      counts.set(id, bucket)
    }
  }

  const basePath = vehicleCatalogPath(vehicle.modelSlug, vehicle.generationCode, vehicle.year)
  const categories = pruneCategories(tree, counts, basePath)
  const active = trail?.at(-1) || null
  const scopeIds = active ? subtreeIds(findNode(tree, active.id)) : null
  const needle = input.q?.trim().toLowerCase() || ''
  const sort = allowedVehicleSort(input.sort)
  const visible = compatible
    .filter((product) => (scopeIds ? categoryIds(product).some((id) => scopeIds.has(id)) : true))
    .filter((product) => matchesNeedle(product, needle))
    .sort(compareProducts(sort))

  const modelPages = await payload.find({
    collection: 'vehicle-models',
    depth: 1,
    limit: 20,
    pagination: false,
    where: { generationRecord: { equals: generation.id } },
  })
  const modelPage =
    modelPages.docs.find((page) => coversPageYear(page.yearFrom, page.yearTo, vehicle.year)) ||
    modelPages.docs[0]
  const image = modelPage && typeof modelPage.mainImage === 'object' ? modelPage.mainImage : null
  const vehicleName = `Jeep ${vehicle.modelTitle} ${vehicle.generationCode} ${vehicle.year}`

  return {
    activeId: active?.id ?? null,
    basePath,
    categories,
    crumbs: [
      { href: '/', title: 'Главная' },
      { href: basePath, title: vehicleName },
      ...(trail || []).map((node, index, list) => ({
        href: index === list.length - 1 ? undefined : nodeHref(basePath, node),
        title: node.title,
      })),
    ],
    heading: active?.title || 'Подходящие запчасти',
    productCount: visible.length,
    products: visible.map((product) => toShopProduct(product)),
    query: needle,
    sort,
    vehicle: {
      familyId: family.id,
      familySlug: vehicle.modelSlug,
      familyTitle: vehicle.modelTitle,
      generationCode: vehicle.generationCode,
      generationId: generation.id,
      generationTitle: generation.title,
      href: basePath,
      imageAlt: image?.alt || vehicleName,
      imageUrl: image?.url || null,
      year: vehicle.year,
      yearsLabel:
        generation.yearFrom != null && generation.yearTo != null && generation.yearFrom !== generation.yearTo
          ? `${generation.yearFrom}–${generation.yearTo}`
          : String(generation.yearTo ?? generation.yearFrom ?? vehicle.year),
    },
  }
}

function coversPageYear(from: number | null | undefined, to: number | null | undefined, year: number) {
  if (typeof from === 'number' && year < from) return false
  if (typeof to === 'number' && year > to) return false
  return true
}

function categoryIds(product: Product): number[] {
  return (product.categories || []).flatMap((item) => {
    if (typeof item === 'number') return [item]
    return typeof item?.id === 'number' ? [item.id] : []
  })
}

function subtreeIds(node: CatalogNode | null): Set<number> {
  const ids = new Set<number>()
  const walk = (current: CatalogNode) => {
    ids.add(current.id)
    current.children.forEach(walk)
  }
  if (node) walk(node)
  return ids
}

function findNode(nodes: CatalogNode[], id: number): CatalogNode | null {
  for (const node of nodes) {
    if (node.id === id) return node
    const child = findNode(node.children, id)
    if (child) return child
  }
  return null
}

function nodeHref(basePath: string, node: CatalogNode) {
  const suffix = node.href.replace(/^\/katalog\/?/, '')
  return suffix ? `${basePath}/${suffix}` : basePath
}

function pruneCategories(
  nodes: CatalogNode[],
  counts: Map<number, Set<number>>,
  basePath: string,
): ShopCategory[] {
  return nodes.flatMap((node) => {
    const children = pruneCategories(node.children, counts, basePath)
    const ids = subtreeIds(node)
    const productIds = new Set<number>()
    for (const id of ids) {
      for (const productId of counts.get(id) || []) productIds.add(productId)
    }
    if (productIds.size === 0) return []
    return [
      {
        id: node.id,
        title: node.title,
        href: nodeHref(basePath, node),
        count: productIds.size,
        children,
      },
    ]
  })
}

function matchesNeedle(product: Product, needle: string) {
  if (!needle) return true
  const crosses = (product.crossReferenceNumbers || []).flatMap((item) => (item.number ? [item.number] : []))
  const haystack = [product.title, product.shopArticle, product.oemNumber, product.manufacturerPartNumber, ...crosses]
    .filter((value): value is string => Boolean(value))
    .join(' ')
    .toLowerCase()
  return haystack.includes(needle)
}

function compareProducts(sort: string) {
  return (left: Product, right: Product) => {
    if (sort === 'priceInRUB' || sort === '-priceInRUB') {
      const direction = sort.startsWith('-') ? -1 : 1
      const leftPrice = typeof left.priceInRUB === 'number' ? left.priceInRUB : null
      const rightPrice = typeof right.priceInRUB === 'number' ? right.priceInRUB : null
      if (leftPrice == null && rightPrice == null) return left.title.localeCompare(right.title, 'ru')
      if (leftPrice == null) return 1
      if (rightPrice == null) return -1
      if (leftPrice !== rightPrice) return (leftPrice - rightPrice) * direction
    }
    if (sort === '-createdAt') return right.createdAt.localeCompare(left.createdAt)
    return left.title.localeCompare(right.title, 'ru')
  }
}

function toShopProduct(product: Product): ShopProduct {
  const image = product.gallery?.[0]?.image
  const media = image && typeof image === 'object' ? image : null
  return {
    id: product.id,
    title: product.title,
    href: productHref(product),
    imageUrl: media?.url || null,
    imageAlt: media?.alt || product.title,
    oemNumber: product.oemNumber || null,
    priceRub: typeof product.priceInRUB === 'number' ? product.priceInRUB : null,
    inventory: typeof product.inventory === 'number' ? product.inventory : null,
    restrictions: describeFitments(product.fitments).restrictions,
  }
}

import type { Metadata } from 'next'

import { StorefrontHome } from '@/components/storefront/StorefrontHome'
import { categoryHasProducts, getCategoryTree, getPublishedProductCategoryIds } from '@/utilities/catalog'
import { loadStorefrontCatalog } from '@/utilities/storefront-catalog'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  description: 'Запчасти Jeep: каталог, подбор по году и модели, корзина и оформление заказа.',
  title: 'Jeep-Part',
}

export default async function StorefrontPage() {
  const [tree, catalog, productCategoryIds] = await Promise.all([
    getCategoryTree(),
    loadStorefrontCatalog(),
    getPublishedProductCategoryIds(),
  ])
  const stocked = tree.filter((category) => categoryHasProducts(category, productCategoryIds))

  return (
    <StorefrontHome
      categories={stocked.map((category) => ({
        id: category.id,
        title: category.title,
        href: category.href,
        slug: category.slug,
      }))}
      fitment={catalog.fitment}
      products={catalog.products}
    />
  )
}

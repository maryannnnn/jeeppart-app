import type { Media, Product } from '@/payload-types'

import { RenderBlocks } from '@/blocks/RenderBlocks'
import { GridTileImage } from '@/components/Grid/tile'
import { Gallery } from '@/components/product/Gallery'
import { ProductCatalogDetails } from '@/components/product/ProductCatalogDetails'
import { ProductDescription } from '@/components/product/ProductDescription'
import { productHref } from '@/utilities/product-href'
import Link from 'next/link'
import React, { Suspense } from 'react'

export function ProductScreen({ product }: { product: Product }) {
  const gallery =
    product.gallery
      ?.filter((item) => typeof item.image === 'object')
      .map((item) => ({
        ...item,
        image: item.image as Media,
      })) || []
  const metaImage = typeof product.meta?.image === 'object' ? product.meta.image : undefined
  const price = typeof product.priceInRUB === 'number' ? product.priceInRUB : product.priceInUSD
  const productJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.longTitle || product.title,
    image: metaImage?.url,
    offers: {
      '@type': 'Offer',
      price,
      priceCurrency: typeof product.priceInRUB === 'number' ? 'RUB' : 'USD',
    },
  }
  const relatedProducts =
    product.relatedProducts?.filter((relatedProduct) => typeof relatedProduct === 'object') ?? []

  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }} type="application/ld+json" />
      <div className="ds-section">
        <div className="ds-container">
          <div className="flex flex-col gap-8 lg:flex-row lg:gap-10">
            <div className="w-full lg:w-1/2">
              <Suspense fallback={<div className="aspect-square w-full" />}>
                {gallery.length > 0 ? <Gallery gallery={gallery} /> : null}
              </Suspense>
            </div>
            <div className="w-full lg:w-1/2">
              <ProductDescription product={product} />
            </div>
          </div>
        </div>
        <ProductCatalogDetails product={product} />
        {product.layout?.length ? <RenderBlocks blocks={product.layout} /> : null}
        {relatedProducts.length ? (
          <div className="ds-container pb-12">
            <h2 className="mb-4 text-2xl font-semibold">Связанные товары</h2>
            <ul className="flex gap-4 overflow-x-auto">
              {relatedProducts.map((related) => (
                <li className="w-48 shrink-0" key={related.id}>
                  <Link href={productHref(related)}>
                    {typeof related.meta?.image === 'object' && related.meta.image ? (
                      <GridTileImage
                        label={{ amount: related.priceInUSD || 0, title: related.title }}
                        media={related.meta.image}
                      />
                    ) : null}
                    <span className="mt-2 block text-sm">{related.title}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </>
  )
}

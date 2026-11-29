import type { Media } from '@/payload-types'

import { ProductScreen } from '@/components/product/ProductScreen'
import { queryProductBySlug } from '@/utilities/query-product'
import { notFound, redirect } from 'next/navigation'
import { Metadata } from 'next'

type Args = {
  params: Promise<{
    slug: string
  }>
}

export async function generateMetadata({ params }: Args): Promise<Metadata> {
  const { slug } = await params
  const product = await queryProductBySlug(slug)
  if (!product) return notFound()

  const gallery = product.gallery?.filter((item) => typeof item.image === 'object') || []
  const metaImage = typeof product.meta?.image === 'object' ? product.meta.image : undefined
  const seoImage = metaImage || (gallery.length ? (gallery[0]?.image as Media) : undefined)

  return {
    alternates: {
      canonical: product.catalogPath || `/products/${product.slug}`,
    },
    description: product.meta?.description || '',
    openGraph: seoImage?.url
      ? {
          images: [
            {
              alt: seoImage.alt,
              height: seoImage.height!,
              url: seoImage.url,
              width: seoImage.width!,
            },
          ],
        }
      : null,
    robots: {
      follow: false,
      googleBot: {
        follow: false,
        index: false,
        noarchive: true,
        noimageindex: true,
        nosnippet: true,
      },
      index: false,
      noarchive: true,
      noimageindex: true,
      nosnippet: true,
    },
    title: product.meta?.title || product.longTitle || product.title,
  }
}

export default async function ProductPage({ params }: Args) {
  const { slug } = await params
  const product = await queryProductBySlug(slug)
  if (!product) return notFound()
  if (product.catalogPath) redirect(product.catalogPath)
  return <ProductScreen product={product} />
}

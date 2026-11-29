import type { Product, Variant } from '@/payload-types'

import Link from 'next/link'
import React from 'react'
import clsx from 'clsx'
import { Media } from '@/components/Media'
import { Price } from '@/components/Price'
import { describeFitments } from '@/utilities/fitment-display'
import { formatRub, productHref } from '@/utilities/product-href'

type Props = {
  product: Partial<Product>
}

export const ProductGridItem: React.FC<Props> = ({ product }) => {
  const { gallery, priceInUSD, title } = product

  let price = priceInUSD

  const variants = product.variants?.docs

  if (variants && variants.length > 0) {
    const variant = variants[0]
    if (
      variant &&
      typeof variant === 'object' &&
      variant?.priceInUSD &&
      typeof variant.priceInUSD === 'number'
    ) {
      price = variant.priceInUSD
    }
  }

  const image =
    gallery?.[0]?.image && typeof gallery[0]?.image !== 'string' ? gallery[0]?.image : false
  const compatibility = describeFitments(product.fitments)

  return (
    <article className="ds-product-card h-full overflow-hidden">
      <Link className="group flex h-full flex-col gap-3 p-4" href={productHref(product)}>
        {image ? (
          <Media
            className="ds-product-media relative"
            height={80}
            imgClassName={clsx('h-full w-full object-contain', {
              'transition duration-300 ease-in-out group-hover:scale-105': true,
            })}
            resource={image}
            width={80}
          />
        ) : null}
        <h3 className="ds-product-name line-clamp-2">{title}</h3>
        {compatibility.label ? <p className="ds-caption">{compatibility.label}</p> : null}
        {compatibility.restrictions.length > 0 ? (
          <p className="ds-oem">{compatibility.restrictions.join(' · ')}</p>
        ) : null}
        {product.oemNumber ? <p className="ds-oem">OEM {product.oemNumber}</p> : null}
        {product.shopArticle ? <p className="ds-caption">Артикул {product.shopArticle}</p> : null}
        {typeof product.priceInRUB === 'number' ? (
          <div className="ds-price mt-auto">{formatRub(product.priceInRUB)}</div>
        ) : typeof price === 'number' ? (
          <div className="ds-price mt-auto">
            <Price amount={price} />
          </div>
        ) : null}
      </Link>
    </article>
  )
}

'use client'

import { ShoppingBag, X } from 'lucide-react'
import Link from 'next/link'

import { formatMoney, type CatalogProduct } from '@/components/storefront/catalog'
import { useStorefront } from '@/components/storefront/storefront-context'
import { Button } from '@/design-system'

export function ProductQuickView() {
  const { quickView } = useStorefront()
  if (!quickView) return null
  return <QuickViewDialog key={quickView.id} product={quickView} />
}

function QuickViewDialog({ product }: { product: CatalogProduct }) {
  const { addToCart, closeQuickView, fitmentStatus } = useStorefront()
  const match = fitmentStatus(product)
  const outOfStock = product.inventory === 0

  return (
    <div className="ds-overlay flex items-end justify-center p-3 sm:items-center sm:p-6">
      <button aria-label="Закрыть карточку" className="absolute inset-0" onClick={closeQuickView} type="button" />
      <div aria-labelledby="quick-view-title" aria-modal="true" className="ds-modal relative z-10" role="dialog">
        <div className="flex items-start justify-between gap-4 border-b border-[var(--ds-divider)] p-5">
          <div>
            <p className="ds-oem text-[var(--ds-primary-ink)]">
              {product.oemNumber ? `OEM ${product.oemNumber}` : 'OEM не указан'}
              {product.shopArticle ? ` · артикул ${product.shopArticle}` : ''}
            </p>
            <h2 className="ds-h3 mt-1" id="quick-view-title">
              {product.title}
            </h2>
          </div>
          <button aria-label="Закрыть" className="ds-btn ds-btn-ghost" onClick={closeQuickView} type="button">
            <X size={20} />
          </button>
        </div>

        <div className="grid gap-5 p-5">
          {match ? (
            <p className={`ds-badge ${match.status === 'fit' ? 'ds-fit-yes' : 'ds-fit-no'}`}>{match.text}</p>
          ) : null}
          {product.crossNumbers.length > 0 ? (
            <p className="ds-oem flex flex-nowrap gap-x-3 overflow-x-auto">
              {product.crossNumbers.map((number) => (
                <span className="whitespace-nowrap" key={number}>
                  {number}
                </span>
              ))}
            </p>
          ) : null}
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="ds-price">{formatMoney(product.price)}</p>
              {product.compareAt ? <p className="ds-price-old">{formatMoney(product.compareAt)}</p> : null}
            </div>
            <p className="ds-caption">{outOfStock ? 'Нет в наличии' : 'В наличии'}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button disabled={outOfStock} onClick={() => addToCart(product.id)}>
              <ShoppingBag size={16} />
              В корзину
            </Button>
            <Link className="ds-btn ds-btn-secondary" href={product.href} onClick={closeQuickView}>
              Открыть карточку
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

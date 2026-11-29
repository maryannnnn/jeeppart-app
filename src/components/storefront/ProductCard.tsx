'use client'

import { Check, Copy, Eye, Minus, Plus, ShoppingBag, Wrench } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'

import { formatMoney, type CatalogProduct } from '@/components/storefront/catalog'
import { formatRub } from '@/utilities/product-href'
import { useStorefront } from '@/components/storefront/storefront-context'
import { Button } from '@/design-system'

export function ProductCard({
  product,
  showQuickView = true,
  vehicleName,
}: {
  product: CatalogProduct
  showQuickView?: boolean
  vehicleName?: string
}) {
  const { addToCart, fitmentStatus, notify, openQuickView } = useStorefront()
  const match = vehicleName ? null : fitmentStatus(product)
  const [quantity, setQuantity] = useState(1)
  const [copied, setCopied] = useState(false)
  const outOfStock = product.inventory === 0
  const maxQuantity = typeof product.inventory === 'number' ? Math.max(product.inventory, 1) : 99
  const applicability = vehicleName
    ? `Применимость: ${vehicleName}`
    : match?.status === 'fit'
      ? match.text
      : product.fitmentLabel
        ? `Применимость: ${product.fitmentLabel}`
        : ''

  const copyOem = async () => {
    if (!product.oemNumber) return
    const value = product.oemNumber
    let copiedValue = false
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value)
        copiedValue = true
      }
    } catch {
      copiedValue = false
    }
    if (!copiedValue) {
      const area = document.createElement('textarea')
      area.value = value
      area.setAttribute('readonly', '')
      area.style.position = 'fixed'
      area.style.left = '-9999px'
      document.body.appendChild(area)
      area.select()
      copiedValue = document.execCommand('copy')
      area.remove()
    }
    if (!copiedValue) {
      notify('Не удалось скопировать номер')
      return
    }
    setCopied(true)
    notify('Скопировано')
    window.setTimeout(() => setCopied(false), 1600)
  }

  return (
    <article className="ds-product-card flex flex-col overflow-hidden">
      <div className="flex flex-1 gap-3 p-3 lg:flex-col lg:p-4">
        <Link
          className="relative block h-28 w-28 shrink-0 overflow-hidden rounded-[var(--ds-radius-md)] bg-[var(--ds-muted-bg)] lg:aspect-square lg:h-auto lg:w-full"
          href={product.href}
        >
          {product.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img alt={product.title} className="h-full w-full object-contain" src={product.imageUrl} />
          ) : (
            <span className="grid h-full place-items-center">
              <Wrench className="opacity-60" size={36} />
            </span>
          )}
        </Link>
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <Link className="ds-product-name line-clamp-3 hover:underline" href={product.href}>
            {product.title}
          </Link>
          {product.oemNumber ? (
            <div className="flex items-center gap-1">
              <span className="ds-oem ds-oem-chip">OEM: {product.oemNumber}</span>
              <button
                aria-label={copied ? 'OEM скопирован' : `Скопировать OEM ${product.oemNumber}`}
                className="ds-btn ds-btn-ghost h-11 w-11 shrink-0 p-0"
                onClick={copyOem}
                type="button"
              >
                {copied ? <Check size={16} /> : <Copy size={16} />}
              </button>
            </div>
          ) : null}
          {applicability ? (
            <p className="ds-badge ds-fit-yes w-fit">
              <span className="lg:hidden">{vehicleName || match?.status === 'fit' ? 'Подходит вашему Jeep' : applicability}</span>
              <span className="hidden lg:inline">{applicability}</span>
            </p>
          ) : null}
          {product.fitmentNotes.length > 0 ? (
            <p className="ds-caption">{product.fitmentNotes.join(' · ')}</p>
          ) : null}
          <p className="ds-price mt-auto">
            {product.priceRub != null ? formatRub(product.priceRub) : formatMoney(product.price)}
          </p>
          {typeof product.inventory === 'number' ? (
            <p className="ds-caption">{product.inventory === 0 ? 'Нет в наличии' : `В наличии: ${product.inventory}`}</p>
          ) : null}
        </div>
      </div>
      <div className="ds-product-actions flex items-center gap-2 p-3">
        <div className="flex items-center rounded-[var(--ds-radius-md)] border border-[var(--ds-border)]">
          <button
            aria-label="Уменьшить количество"
            className="ds-btn ds-btn-ghost h-11 w-11 p-0"
            disabled={quantity <= 1}
            onClick={() => setQuantity((current) => Math.max(1, current - 1))}
            type="button"
          >
            <Minus size={16} />
          </button>
          <span className="w-8 text-center text-sm font-bold">{quantity}</span>
          <button
            aria-label="Увеличить количество"
            className="ds-btn ds-btn-ghost h-11 w-11 p-0"
            disabled={quantity >= maxQuantity}
            onClick={() => setQuantity((current) => Math.min(maxQuantity, current + 1))}
            type="button"
          >
            <Plus size={16} />
          </button>
        </div>
        {showQuickView ? (
          <Button aria-label="Быстрый просмотр" className="h-11 w-11 p-0" onClick={() => openQuickView(product.id)} variant="secondary">
            <Eye size={16} />
          </Button>
        ) : null}
        <Button className="h-11 flex-1" disabled={outOfStock} onClick={() => addToCart(product.id, quantity)}>
          <ShoppingBag size={16} />
          В корзину
        </Button>
      </div>
    </article>
  )
}

'use client'

import { Search, X } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useId, useRef, useState } from 'react'

import { formatMoney } from '@/components/storefront/catalog'
import { formatRub } from '@/utilities/product-href'
import { searchCatalog, type CatalogSearchHit } from '@/components/storefront/search-catalog'
import { useStorefront } from '@/components/storefront/storefront-context'

export function SearchAutocomplete({ inline = false }: { inline?: boolean }) {
  const inputId = useId()
  const panelRef = useRef<HTMLDivElement>(null)
  const { garage, searchOpen, searchQuery, setSearchOpen, setSearchQuery } = useStorefront()
  const [hits, setHits] = useState<CatalogSearchHit[]>([])
  const showPanel = searchOpen && searchQuery.trim().length > 0

  useEffect(() => {
    const query = searchQuery.trim()
    if (query.length < 2) {
      setHits([])
      return
    }
    let active = true
    const timer = window.setTimeout(() => {
      void searchCatalog(
        query,
        garage ? { generationId: garage.generationId, year: garage.year } : undefined,
      ).then((next) => {
        if (active) setHits(next)
      })
    }, 250)
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [garage, searchQuery])

  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (!panelRef.current?.contains(event.target as Node)) setSearchOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    return () => document.removeEventListener('mousedown', onPointerDown)
  }, [setSearchOpen])

  return (
    <div className="ds-search" ref={panelRef}>
      <label className="sr-only" htmlFor={inputId}>
        Поиск по артикулу, OEM и кросс-номерам
      </label>
      <Search aria-hidden className="ds-search-icon" size={16} />
      <input
        className="ds-input"
        id={inputId}
        onChange={(event) => {
          setSearchQuery(event.target.value)
          setSearchOpen(true)
        }}
        onFocus={() => setSearchOpen(true)}
        placeholder="Артикул, OEM или кросс-номер"
        value={searchQuery}
      />
      {searchQuery ? (
        <button
          aria-label="Очистить поиск"
          className="ds-search-clear rounded-md p-1"
          onClick={() => {
            setSearchQuery('')
            setSearchOpen(false)
          }}
          type="button"
        >
          <X size={16} />
        </button>
      ) : null}

      {showPanel ? (
        <div className={inline ? 'ds-search-panel ds-search-panel-inline' : 'ds-search-panel'} role="listbox">
          <div className="ds-caption flex items-center justify-between px-3 py-2">
            <span>Найдено: {hits.length}</span>
            <button className="ds-btn-ghost" onClick={() => setSearchOpen(false)} type="button">
              Закрыть
            </button>
          </div>
          {hits.length > 0 ? (
            hits.map((product) => (
              <Link
                key={product.id}
                className="ds-search-item"
                href={product.href}
                onClick={() => setSearchOpen(false)}
              >
                <span className="min-w-0">
                  <span className="ds-oem ds-oem-chip">
                    {product.oemNumber ? `OEM ${product.oemNumber}` : product.shopArticle || 'Без номера'}
                  </span>
                  <span className="ds-product-name mt-1 block truncate">{product.title}</span>
                </span>
                <span className="ds-small shrink-0 font-extrabold">
                  {product.priceRub != null ? formatRub(product.priceRub) : formatMoney(product.price)}
                </span>
              </Link>
            ))
          ) : (
            <p className="ds-small px-4 py-6 text-center text-[var(--ds-text-secondary)]">
              {searchQuery.trim().length < 2
                ? 'Введите хотя бы 2 символа.'
                : `По запросу «${searchQuery.trim()}» опубликованных товаров нет.`}
            </p>
          )}
        </div>
      ) : null}
    </div>
  )
}

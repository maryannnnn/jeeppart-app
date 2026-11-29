'use client'

import { Menu, X } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useMemo, useState, type ReactNode } from 'react'

import { ProductCard } from '@/components/storefront/ProductCard'
import type { CatalogProduct, GarageVehicle } from '@/components/storefront/catalog'
import { useStorefront } from '@/components/storefront/storefront-context'
import type { ShopCategory, ShopProduct, VehicleShop } from '@/utilities/vehicle-shop'

const sortOptions = [
  { label: 'По названию', value: 'title' },
  { label: 'Сначала новые', value: '-createdAt' },
  { label: 'Цена: по возрастанию', value: 'priceInRUB' },
  { label: 'Цена: по убыванию', value: '-priceInRUB' },
]

export function VehicleCatalog({ shop }: { shop: VehicleShop }) {
  const { adoptGarage, resetGarage, setGarageOpen } = useStorefront()
  const [menuOpen, setMenuOpen] = useState(false)
  const vehicleName = `Jeep ${shop.vehicle.familyTitle} ${shop.vehicle.generationCode}, ${shop.vehicle.year}`
  const activeParent = useMemo(
    () => shop.categories.find((category) => contains(category, shop.activeId)) || null,
    [shop.activeId, shop.categories],
  )

  useEffect(() => {
    const vehicle: GarageVehicle = {
      familyId: shop.vehicle.familyId,
      familySlug: shop.vehicle.familySlug,
      familyTitle: shop.vehicle.familyTitle,
      generationCode: shop.vehicle.generationCode,
      generationId: shop.vehicle.generationId,
      href: shop.vehicle.href,
      year: shop.vehicle.year,
      yearsLabel: shop.vehicle.yearsLabel,
    }
    adoptGarage(vehicle)
  }, [adoptGarage, shop.vehicle])

  useEffect(() => {
    if (!menuOpen) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [menuOpen])

  return (
    <div className="ds-section">
      <div className="ds-container grid gap-6">
        <header className="ds-card grid gap-4 rounded-[var(--ds-radius-lg)] p-4 md:grid-cols-[8rem_minmax(0,1fr)] md:items-center">
          {shop.vehicle.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              alt={shop.vehicle.imageAlt}
              className="h-28 w-full rounded-[var(--ds-radius-md)] object-contain"
              src={shop.vehicle.imageUrl}
            />
          ) : null}
          <div className="grid gap-3">
            <nav aria-label="Хлебные крошки" className="ds-caption flex flex-wrap gap-x-2 gap-y-1">
              {shop.crumbs.map((crumb, index) => (
                <span key={`${crumb.title}-${index}`}>
                  {index > 0 ? <span className="mr-2">/</span> : null}
                  {crumb.href ? <Link href={crumb.href}>{crumb.title}</Link> : <span>{crumb.title}</span>}
                </span>
              ))}
            </nav>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="ds-h2">{vehicleName}</h1>
              <span className="ds-badge ds-fit-yes">Ваш автомобиль</span>
            </div>
            <p className="ds-caption">
              {shop.vehicle.year} · {shop.vehicle.familyTitle} · {shop.vehicle.generationCode}
            </p>
            <div className="flex flex-wrap gap-2">
              <button className="ds-btn ds-btn-secondary h-11" onClick={() => setGarageOpen(true)} type="button">
                Изменить автомобиль
              </button>
              <button className="ds-btn ds-btn-ghost h-11" onClick={resetGarage} type="button">
                Сбросить авто
              </button>
            </div>
          </div>
        </header>

        <form action={currentPath(shop)} className="flex gap-2" role="search">
          {shop.sort !== 'title' ? <input name="sort" type="hidden" value={shop.sort} /> : null}
          <label className="sr-only" htmlFor="vehicle-part-search">
            Поиск запчастей
          </label>
          <input
            className="ds-input h-11 min-w-0 flex-1"
            defaultValue={shop.query}
            id="vehicle-part-search"
            name="q"
            placeholder="Название, OEM, артикул или кросс-номер"
            type="search"
          />
          <button className="ds-btn ds-btn-primary h-11" type="submit">
            Найти
          </button>
        </form>

        <div className="grid items-start gap-6 lg:grid-cols-[16rem_minmax(0,1fr)]">
          <aside className="hidden lg:block">
            <CategoryTree activeId={shop.activeId} basePath={shop.basePath} categories={shop.categories} />
          </aside>

          <div className="min-w-0">
            <div className="mb-3 flex items-center gap-2 lg:hidden">
              <button className="ds-btn ds-btn-secondary h-11 shrink-0" onClick={() => setMenuOpen(true)} type="button">
                <Menu size={16} />
                Все категории
              </button>
            </div>
            <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-2 lg:hidden">
              <Chip active={shop.activeId == null} href={shop.basePath}>
                Все
              </Chip>
              {shop.categories.map((category) => (
                <Chip active={contains(category, shop.activeId)} href={category.href} key={category.id}>
                  {category.title} ({category.count})
                </Chip>
              ))}
            </div>
            {activeParent && activeParent.children.length > 0 ? (
              <div className="-mx-1 mb-3 flex gap-2 overflow-x-auto px-1 pb-2 lg:hidden">
                <Chip active={shop.activeId === activeParent.id} href={activeParent.href}>
                  Все в разделе
                </Chip>
                {activeParent.children.map((category) => (
                  <Chip active={category.id === shop.activeId} href={category.href} key={category.id}>
                    {category.title} ({category.count})
                  </Chip>
                ))}
              </div>
            ) : null}

            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="ds-h3">{shop.heading}</h2>
                <p className="ds-caption mt-1">Найдено: {shop.productCount}</p>
              </div>
              <div className="flex gap-2 overflow-x-auto pb-1 text-sm">
                {sortOptions.map((option) => (
                  <Link
                    className={
                      shop.sort === option.value
                        ? 'ds-badge ds-badge-neutral shrink-0 font-bold'
                        : 'ds-badge ds-badge-neutral shrink-0 opacity-70'
                    }
                    href={sortHref(shop, option.value)}
                    key={option.value}
                  >
                    {option.label}
                  </Link>
                ))}
              </div>
            </div>

            {shop.products.length > 0 ? (
              <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                {shop.products.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={toCatalogProduct(product)}
                    showQuickView={false}
                    vehicleName={vehicleName}
                  />
                ))}
              </div>
            ) : (
              <p className="ds-card rounded-[var(--ds-radius-lg)] px-4 py-10 text-center">
                Для этого автомобиля в выбранном разделе подходящих товаров нет.
              </p>
            )}
          </div>
        </div>
      </div>

      {menuOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button aria-label="Закрыть категории" className="absolute inset-0 bg-black/45" onClick={() => setMenuOpen(false)} type="button" />
          <aside className="absolute inset-y-0 left-0 flex w-[min(100%,22rem)] flex-col bg-[var(--ds-card)] text-[var(--ds-text)] shadow-xl">
            <div className="flex items-center justify-between border-b border-[var(--ds-divider)] p-4">
              <h2 className="ds-h4">Все категории</h2>
              <button aria-label="Закрыть" className="ds-btn ds-btn-ghost h-11 w-11 p-0" onClick={() => setMenuOpen(false)} type="button">
                <X size={18} />
              </button>
            </div>
            <div className="overflow-y-auto p-3">
              <CategoryTree
                activeId={shop.activeId}
                basePath={shop.basePath}
                categories={shop.categories}
                onNavigate={() => setMenuOpen(false)}
              />
            </div>
          </aside>
        </div>
      ) : null}
    </div>
  )
}

function CategoryTree({
  activeId,
  basePath,
  categories,
  onNavigate,
}: {
  activeId: number | null
  basePath: string
  categories: ShopCategory[]
  onNavigate?: () => void
}) {
  return (
    <nav aria-label="Категории автомобиля">
      <Link
        className={rowClass(activeId == null)}
        href={basePath}
        onClick={onNavigate}
      >
        <span>Все подходящие</span>
      </Link>
      <ul className="mt-2 grid gap-1">
        {categories.map((category) => (
          <CategoryBranch activeId={activeId} category={category} key={category.id} onNavigate={onNavigate} />
        ))}
      </ul>
    </nav>
  )
}

function CategoryBranch({
  activeId,
  category,
  onNavigate,
}: {
  activeId: number | null
  category: ShopCategory
  onNavigate?: () => void
}) {
  const openByDefault = contains(category, activeId)
  const [open, setOpen] = useState(openByDefault)

  return (
    <li>
      <div className="flex items-stretch gap-1">
        {category.children.length > 0 ? (
          <button
            aria-expanded={open}
            aria-label={open ? `Свернуть ${category.title}` : `Раскрыть ${category.title}`}
            className="ds-btn ds-btn-ghost h-11 w-11 shrink-0 p-0"
            onClick={() => setOpen((current) => !current)}
            type="button"
          >
            {open ? '−' : '+'}
          </button>
        ) : (
          <span className="w-11 shrink-0" />
        )}
        <Link className={rowClass(category.id === activeId)} href={category.href} onClick={onNavigate}>
          <span className="min-w-0 truncate">{category.title}</span>
          <span className="ds-caption shrink-0">{category.count}</span>
        </Link>
      </div>
      {open && category.children.length > 0 ? (
        <ul className="mt-1 grid gap-1 pl-6">
          {category.children.map((child) => (
            <CategoryBranch activeId={activeId} category={child} key={child.id} onNavigate={onNavigate} />
          ))}
        </ul>
      ) : null}
    </li>
  )
}

function Chip({ active, children, href }: { active: boolean; children: ReactNode; href: string }) {
  return (
    <Link
      className={`inline-flex h-11 shrink-0 items-center rounded-full border px-3 text-sm font-bold ${
        active
          ? 'border-[var(--ds-primary)] bg-[var(--ds-primary)] text-[var(--ds-primary-text)]'
          : 'border-[var(--ds-border)] bg-[var(--ds-card)] text-[var(--ds-text)]'
      }`}
      href={href}
    >
      {children}
    </Link>
  )
}

function rowClass(active: boolean) {
  return `flex min-h-11 min-w-0 flex-1 items-center justify-between gap-2 rounded-[var(--ds-radius-md)] px-3 py-2 text-sm font-bold ${
    active ? 'bg-[var(--ds-primary-soft)] text-[var(--ds-primary-ink)]' : 'hover:bg-[var(--ds-muted-bg)]'
  }`
}

function contains(category: ShopCategory, activeId: number | null): boolean {
  if (activeId == null) return false
  if (category.id === activeId) return true
  return category.children.some((child) => contains(child, activeId))
}

function currentPath(shop: VehicleShop) {
  const active = findCategory(shop.categories, shop.activeId)
  return active?.href || shop.basePath
}

function findCategory(categories: ShopCategory[], id: number | null): ShopCategory | null {
  if (id == null) return null
  for (const category of categories) {
    if (category.id === id) return category
    const child = findCategory(category.children, id)
    if (child) return child
  }
  return null
}

function sortHref(shop: VehicleShop, sort: string) {
  const params = new URLSearchParams()
  if (shop.query) params.set('q', shop.query)
  if (sort !== 'title') params.set('sort', sort)
  const query = params.toString()
  const path = currentPath(shop)
  return query ? `${path}?${query}` : path
}

function toCatalogProduct(product: ShopProduct): CatalogProduct {
  return {
    compareAt: null,
    crossNumbers: [],
    fitmentGenerationIds: [],
    fitmentLabel: '',
    fitmentNotes: product.restrictions,
    fitmentYears: [],
    href: product.href,
    id: product.id,
    imageUrl: product.imageUrl,
    inventory: product.inventory,
    manufacturerPartNumber: null,
    modelIds: [],
    oemNumber: product.oemNumber,
    price: null,
    priceRub: product.priceRub,
    shopArticle: null,
    slug: '',
    title: product.title,
  }
}

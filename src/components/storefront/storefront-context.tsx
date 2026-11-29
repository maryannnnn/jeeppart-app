'use client'

import { useCart } from '@payloadcms/plugin-ecommerce/client/react'
import {
  createContext,
  useContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'

import {
  familiesForYear,
  formatMoney,
  garageFromGeneration,
  generationsFor,
  initialDraft,
  productMatchesQuery,
  type CatalogProduct,
  type FitmentData,
  type GarageVehicle,
  type VehicleDraft,
} from '@/components/storefront/catalog'
import { DEFAULT_THEME_ID, getTheme, themes, type StoreTheme, type ThemeId } from '@/design-system'
import { formatRub } from '@/utilities/product-href'
import type { Cart, Product } from '@/payload-types'

export type { CatalogProduct, FitmentData, GarageVehicle, VehicleDraft }

type CartLine = NonNullable<Cart['items']>[number]

export type ShopCartLine = {
  key: string
  title: string
  oem: string
  price: number | null
  priceRub: number | null
  quantity: number
  raw: CartLine
}

type StorefrontContextValue = {
  theme: StoreTheme
  themes: StoreTheme[]
  setThemeId: (id: ThemeId) => void
  fitment: FitmentData
  draft: VehicleDraft
  setDraft: (patch: Partial<VehicleDraft>) => void
  garage: GarageVehicle | null
  onlyCompatible: boolean
  setOnlyCompatible: (value: boolean) => void
  applyDraft: () => void
  adoptGarage: (vehicle: GarageVehicle) => void
  resetGarage: () => void
  searchQuery: string
  setSearchQuery: (value: string) => void
  searchOpen: boolean
  setSearchOpen: (value: boolean) => void
  visibleProducts: CatalogProduct[]
  quickView: CatalogProduct | null
  openQuickView: (id: number) => void
  closeQuickView: () => void
  cartOpen: boolean
  setCartOpen: (value: boolean) => void
  mobileOpen: boolean
  setMobileOpen: (value: boolean) => void
  garageOpen: boolean
  setGarageOpen: (value: boolean) => void
  cart: ShopCartLine[]
  cartCount: number
  cartTotalLabel: string
  addToCart: (productId: number, quantity?: number) => void
  changeQuantity: (line: ShopCartLine, delta: number) => void
  removeFromCart: (line: ShopCartLine) => void
  toast: string | null
  notify: (message: string) => void
  fitmentStatus: (product: CatalogProduct) => { status: 'fit' | 'not-fit'; text: string } | null
}

const StorefrontContext = createContext<StorefrontContextValue | null>(null)
const THEME_STORAGE_KEY = 'jeep-storefront-theme'
const GARAGE_STORAGE_KEY = 'jeep-storefront-garage'

function isThemeId(value: string): value is ThemeId {
  return themes.some((theme) => theme.id === value)
}

function productOf(line: CartLine): Product | null {
  return line.product && typeof line.product === 'object' ? line.product : null
}

function toShopLine(line: CartLine, index: number): ShopCartLine {
  const product = productOf(line)
  const variant = line.variant && typeof line.variant === 'object' ? line.variant : null
  const price =
    typeof variant?.priceInUSD === 'number'
      ? variant.priceInUSD
      : typeof product?.priceInUSD === 'number'
        ? product.priceInUSD
        : null

  return {
    key: line.id || `${index}`,
    title: product?.title || 'Товар',
    oem: product?.oemNumber || product?.shopArticle || '',
    price,
    priceRub: typeof product?.priceInRUB === 'number' ? product.priceInRUB : null,
    quantity: line.quantity,
    raw: line,
  }
}

export function StorefrontProvider({
  children,
  fitment,
  products,
}: {
  children: ReactNode
  fitment: FitmentData
  products: CatalogProduct[]
}) {
  const { addItem, cart: shopCart, decrementItem, incrementItem, removeItem } = useCart()
  const [themeId, setThemeIdState] = useState(DEFAULT_THEME_ID)
  const [draft, setDraftState] = useState<VehicleDraft>(() => initialDraft(fitment))
  const [garage, setGarage] = useState<GarageVehicle | null>(null)
  const [onlyCompatible, setOnlyCompatible] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [quickViewId, setQuickViewId] = useState<number | null>(null)
  const [cartOpen, setCartOpen] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [garageOpen, setGarageOpen] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY)
    if (savedTheme && isThemeId(savedTheme)) setThemeIdState(savedTheme)

    const savedGarage = window.localStorage.getItem(GARAGE_STORAGE_KEY)
    if (!savedGarage) return
    try {
      const parsed = JSON.parse(savedGarage) as GarageVehicle
      const restored = garageFromGeneration(fitment, parsed.generationId, parsed.year)
      if (!restored) {
        window.localStorage.removeItem(GARAGE_STORAGE_KEY)
        return
      }
      setGarage(restored)
      setOnlyCompatible(true)
      setDraftState({
        year: restored.year,
        familyId: restored.familyId,
        generationId: restored.generationId,
      })
    } catch {
      window.localStorage.removeItem(GARAGE_STORAGE_KEY)
    }
  }, [fitment])

  const setThemeId = (id: ThemeId) => {
    setThemeIdState(id)
    window.localStorage.setItem(THEME_STORAGE_KEY, id)
  }

  const notify = (message: string) => {
    setToast(message)
    if (toastTimer.current) clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(null), 3200)
  }

  const setDraft = (patch: Partial<VehicleDraft>) => {
    setDraftState((current) => {
      const next = { ...current, ...patch }
      if (patch.familyId != null && patch.generationId == null) {
        next.generationId = generationsFor(fitment, next.year, next.familyId)[0]?.id ?? null
      }
      if (patch.year != null && patch.familyId == null && patch.generationId == null) {
        const familyId = familiesForYear(fitment, next.year)[0]?.id ?? null
        next.familyId = familyId
        next.generationId = generationsFor(fitment, next.year, familyId)[0]?.id ?? null
      }
      return next
    })
  }

  const rememberGarage = (next: GarageVehicle | null) => {
    setGarage(next)
    if (next) window.localStorage.setItem(GARAGE_STORAGE_KEY, JSON.stringify(next))
    else window.localStorage.removeItem(GARAGE_STORAGE_KEY)
  }

  const applyDraft = () => {
    if (draft.generationId == null) return
    const next = garageFromGeneration(fitment, draft.generationId, draft.year)
    if (!next) return
    rememberGarage(next)
    setOnlyCompatible(true)
    setGarageOpen(false)
    setMobileOpen(false)
    notify(`Гараж: Jeep ${next.familyTitle} ${next.generationCode} (${next.year} г.).`)
    window.location.assign(next.href)
  }

  const adoptGarage = useCallback((next: GarageVehicle) => {
    setGarage(next)
    window.localStorage.setItem(GARAGE_STORAGE_KEY, JSON.stringify(next))
    setOnlyCompatible(true)
    setDraftState({
      year: next.year,
      familyId: next.familyId,
      generationId: next.generationId,
    })
  }, [])

  const resetGarage = () => {
    rememberGarage(null)
    setOnlyCompatible(false)
    notify('Гараж сброшен. Показаны опубликованные товары.')
    if (window.location.pathname.startsWith('/katalog/avto')) window.location.assign('/katalog')
  }

  const visibleProducts = useMemo(() => {
    return products.filter((product) => {
      if (
        onlyCompatible &&
        garage &&
        (!product.fitmentGenerationIds.includes(garage.generationId) ||
          !product.fitmentYears.includes(garage.year))
      ) {
        return false
      }
      return productMatchesQuery(product, searchQuery)
    })
  }, [garage, onlyCompatible, products, searchQuery])

  const cart = (shopCart?.items || []).map(toShopLine)
  const cartCount = cart.reduce((sum, line) => sum + line.quantity, 0)
  const rubTotal =
    cart.length > 0 && cart.every((line) => line.priceRub != null)
      ? cart.reduce((sum, line) => sum + (line.priceRub || 0) * line.quantity, 0)
      : null
  const cartTotal =
    typeof shopCart?.subtotal === 'number'
      ? shopCart.subtotal
      : cart.reduce((sum, line) => sum + (line.price || 0) * line.quantity, 0)

  const addToCart = (productId: number, quantity = 1) => {
    void addItem({ product: productId }, quantity).then(
      () => {
        notify('Товар добавлен в корзину')
        setCartOpen(true)
      },
      () => notify('Не удалось добавить товар. Проверьте наличие.'),
    )
  }

  const changeQuantity = (line: ShopCartLine, delta: number) => {
    if (!line.raw.id) return
    if (delta > 0) void incrementItem(line.raw.id)
    else void decrementItem(line.raw.id)
  }

  const removeFromCart = (line: ShopCartLine) => {
    if (line.raw.id) void removeItem(line.raw.id)
  }

  useEffect(() => {
    const locked = cartOpen || mobileOpen || garageOpen || quickViewId != null
    const previous = document.body.style.overflow
    document.body.style.overflow = locked ? 'hidden' : previous
    return () => {
      document.body.style.overflow = previous
    }
  }, [cartOpen, garageOpen, mobileOpen, quickViewId])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setSearchOpen(false)
      setCartOpen(false)
      setMobileOpen(false)
      setGarageOpen(false)
      setQuickViewId(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  useEffect(() => {
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current)
    }
  }, [])

  const value: StorefrontContextValue = {
    theme: getTheme(themeId),
    themes,
    setThemeId,
    fitment,
    draft,
    setDraft,
    garage,
    onlyCompatible,
    setOnlyCompatible,
    applyDraft,
    adoptGarage,
    resetGarage,
    searchQuery,
    setSearchQuery,
    searchOpen,
    setSearchOpen,
    visibleProducts,
    quickView: products.find((product) => product.id === quickViewId) ?? null,
    openQuickView: (id) => {
      setQuickViewId(id)
      setSearchOpen(false)
    },
    closeQuickView: () => setQuickViewId(null),
    cartOpen,
    setCartOpen,
    mobileOpen,
    setMobileOpen,
    garageOpen,
    setGarageOpen,
    cart,
    cartCount,
    cartTotalLabel: rubTotal != null ? formatRub(rubTotal) : formatMoney(cartTotal),
    addToCart,
    changeQuantity,
    removeFromCart,
    toast,
    notify,
    fitmentStatus: (product) => {
      if (!garage) return null
      const label = `Jeep ${garage.familyTitle} ${garage.generationCode} (${garage.year} г.)`
      const matches =
        product.fitmentGenerationIds.includes(garage.generationId) &&
        product.fitmentYears.includes(garage.year)
      if (matches) return { status: 'fit', text: `Применимость: Jeep ${garage.familyTitle} ${garage.generationCode}, ${garage.year}` }
      return { status: 'not-fit', text: `Не связано с ${label}` }
    },
  }

  return <StorefrontContext.Provider value={value}>{children}</StorefrontContext.Provider>
}

export function useStorefront() {
  const value = useContext(StorefrontContext)
  if (!value) throw new Error('useStorefront must be used within StorefrontProvider')
  return value
}

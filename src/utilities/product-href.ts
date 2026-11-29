export function productHref(product: {
  catalogPath?: string | null
  slug?: string | null
}): string {
  if (product.catalogPath) return product.catalogPath
  return `/products/${product.slug}`
}

export function formatRub(value: number): string {
  return new Intl.NumberFormat('ru-RU', {
    currency: 'RUB',
    maximumFractionDigits: 0,
    style: 'currency',
  }).format(value)
}

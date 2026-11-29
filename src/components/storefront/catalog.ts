export type CatalogProduct = {
  id: number
  title: string
  slug: string
  href: string
  price: number | null
  priceRub: number | null
  compareAt: number | null
  imageUrl: string | null
  shopArticle: string | null
  oemNumber: string | null
  manufacturerPartNumber: string | null
  crossNumbers: string[]
  inventory: number | null
  modelIds: number[]
  fitmentGenerationIds: number[]
  fitmentYears: number[]
  fitmentLabel: string
  fitmentNotes: string[]
}

export type FitmentGeneration = {
  id: number
  title: string
  familyId: number | null
  familyTitle: string
  generation: string
  familySlug: string
  yearFrom: number | null
  yearTo: number | null
  ongoing: boolean
  href: string
}

export type FitmentStock = {
  generationId: number
  familyId: number
  year: number
}

export type FitmentData = {
  years: number[]
  families: { id: number; title: string }[]
  generations: FitmentGeneration[]
  stocked?: FitmentStock[]
}

export type VehicleDraft = {
  year: number
  familyId: number | null
  generationId: number | null
}

export type GarageVehicle = {
  year: number
  familyId: number
  familyTitle: string
  familySlug: string
  generationId: number
  generationCode: string
  yearsLabel: string
  href: string
}

export function formatMoney(value: number | null | undefined): string {
  if (typeof value !== 'number') return 'Цена по запросу'
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value)
}

export function coversYear(generation: FitmentGeneration, year: number): boolean {
  if (generation.yearFrom == null || generation.yearTo == null) return false
  return year >= generation.yearFrom && year <= generation.yearTo
}

function stockedRows(fitment: FitmentData | null | undefined) {
  return fitment?.stocked ?? []
}

export function familiesForYear(fitment: FitmentData, year: number) {
  const stocked = stockedRows(fitment)
  if (stocked.length > 0) {
    const ids = new Set(stocked.filter((item) => item.year === year).map((item) => item.familyId))
    return (fitment.families ?? []).filter((family) => ids.has(family.id))
  }
  const ids = new Set(
    (fitment?.generations ?? [])
      .filter((generation) => coversYear(generation, year) && generation.familyId != null)
      .map((generation) => generation.familyId),
  )
  return (fitment?.families ?? []).filter((family) => ids.has(family.id))
}

export function generationsFor(fitment: FitmentData, year: number, familyId: number | null) {
  if (familyId == null) return []
  const stocked = stockedRows(fitment)
  if (stocked.length > 0) {
    const ids = new Set(
      stocked
        .filter((item) => item.year === year && item.familyId === familyId)
        .map((item) => item.generationId),
    )
    return fitment.generations.filter((generation) => ids.has(generation.id))
  }
  return fitment.generations.filter(
    (generation) => generation.familyId === familyId && coversYear(generation, year),
  )
}

export function yearsLabel(generation: FitmentGeneration): string {
  if (generation.yearFrom == null) return generation.title
  if (generation.ongoing) return `${generation.yearFrom}–…`
  if (generation.yearTo == null || generation.yearFrom === generation.yearTo) {
    return String(generation.yearTo ?? generation.yearFrom)
  }
  return `${generation.yearFrom}–${generation.yearTo}`
}

export function initialDraft(fitment: FitmentData): VehicleDraft {
  const year = fitment?.years?.[0] ?? new Date().getFullYear()
  const familyId = familiesForYear(fitment, year)[0]?.id ?? null
  const generationId = generationsFor(fitment, year, familyId)[0]?.id ?? null
  return { year, familyId, generationId }
}

export function garageFromGeneration(
  fitment: FitmentData,
  generationId: number,
  year: number,
): GarageVehicle | null {
  const generation = fitment.generations.find((item) => item.id === generationId)
  const stocked = stockedRows(fitment)
  const listed = stocked.some((item) => item.generationId === generationId && item.year === year)
  if (!generation || generation.familyId == null || !coversYear(generation, year)) return null
  if (stocked.length > 0 && !listed) return null

  return {
    year,
    familyId: generation.familyId,
    familyTitle: generation.familyTitle,
    familySlug: generation.familySlug,
    generationId: generation.id,
    generationCode: generation.generation || generation.title,
    yearsLabel: yearsLabel(generation),
    href: vehicleCatalogPath(generation.familySlug, generation.generation || generation.title, year),
  }
}

export function vehicleCatalogPath(modelSlug: string, generationCode: string, year: number, category = '') {
  const base = `/katalog/avto/${modelSlug}/${generationCode.toLowerCase()}/${year}`
  const suffix = category.replace(/^\/+/, '')
  return suffix ? `${base}/${suffix}` : base
}

export function productMatchesQuery(product: CatalogProduct, query: string): boolean {
  const needle = query.trim().toLowerCase()
  if (!needle) return true
  const haystack = [
    product.title,
    product.shopArticle,
    product.oemNumber,
    product.manufacturerPartNumber,
    ...product.crossNumbers,
  ]
    .filter((value): value is string => Boolean(value))
    .join(' ')
    .toLowerCase()
  return haystack.includes(needle)
}

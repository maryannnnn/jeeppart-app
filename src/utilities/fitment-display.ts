type Named = {
  id?: number
  title?: string | null
  code?: string | null
  year?: number | null
  model?: number | { title?: string | null } | null
}
type FitmentLike = {
  generation?: number | (Named & { model?: number | { title?: string | null } | null }) | null
  year?: number | Named | null
  bodyStyle?: number | Named | null
  trim?: number | Named | null
  engine?: number | Named | null
}

function named(value: FitmentLike['bodyStyle']): Named | null {
  if (!value || typeof value === 'number') return null
  return value
}

export type CompatibilityView = {
  generationIds: number[]
  years: number[]
  label: string
  restrictions: string[]
  rows: Array<{ label: string; value: string }>
}

export function describeFitments(
  fitments: Array<FitmentLike | number> | null | undefined,
): CompatibilityView {
  const list = (fitments || []).filter(
    (item): item is FitmentLike => typeof item === 'object' && item != null,
  )
  const generationIds = new Set<number>()
  const years = new Set<number>()
  const generationLabels = new Set<string>()
  const byGeneration = new Map<string, FitmentLike[]>()

  for (const fitment of list) {
    const generation = named(fitment.generation)
    const year = named(fitment.year)
    if (generation?.id) generationIds.add(generation.id)
    if (typeof year?.year === 'number') years.add(year.year)
    const modelTitle =
      generation && typeof generation.model === 'object' && generation.model?.title
        ? generation.model.title
        : ''
    const label = [modelTitle, generation?.code].filter(Boolean).join(' ')
    if (label) generationLabels.add(label)
    const key = String(generation?.id || label || 'unknown')
    const group = byGeneration.get(key) || []
    group.push(fitment)
    byGeneration.set(key, group)
  }

  const restrictions = new Set<string>()
  for (const group of byGeneration.values()) {
    collectRestriction(group, 'bodyStyle', restrictions)
    collectRestriction(group, 'trim', restrictions)
    collectRestriction(group, 'engine', restrictions)
  }

  const yearList = [...years].sort()
  const rows = [
    yearList.length ? { label: 'Годы', value: yearList.join(', ') } : null,
    generationLabels.size ? { label: 'Модели и поколения', value: [...generationLabels].join(', ') } : null,
    restrictions.size ? { label: 'Ограничения', value: [...restrictions].join(', ') } : null,
  ].flatMap((row) => (row ? [row] : []))

  return {
    generationIds: [...generationIds],
    years: yearList,
    label: [...generationLabels].join(', '),
    restrictions: [...restrictions],
    rows,
  }
}

function collectRestriction(
  group: FitmentLike[],
  key: 'bodyStyle' | 'trim' | 'engine',
  restrictions: Set<string>,
) {
  const values = group.map((fitment) => named(fitment[key])?.title || '')
  if (values.some((value) => !value)) return
  for (const value of values) {
    if (value) restrictions.add(value)
  }
}

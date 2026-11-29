'use client'

import { useField } from '@payloadcms/ui'
import { useEffect, useMemo, useState } from 'react'

type Doc = {
  id: number
  title?: string | null
  code?: string | null
  year?: number | null
  yearFrom?: number | null
  yearTo?: number | null
  ongoing?: boolean | null
  model?: number | { id?: number | null } | null
  generations?: Array<number | { id?: number | null }> | null
}

function idOf(value: Doc['model']): number | null {
  if (typeof value === 'number') return value
  if (value && typeof value === 'object' && typeof value.id === 'number') return value.id
  return null
}

function selected(value: unknown): number[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((item) => {
    if (typeof item === 'number') return [item]
    if (item && typeof item === 'object' && 'id' in item && typeof item.id === 'number') return [item.id]
    return []
  })
}

function covers(doc: Doc, year: number) {
  if (typeof doc.yearFrom !== 'number') return false
  if (typeof doc.yearTo === 'number' && year > doc.yearTo) return false
  return year >= doc.yearFrom
}

export function ProductFitmentField({ path }: { path?: string }) {
  const base = path || 'fitmentSelection'
  const active = useField<boolean>({ path: `${base}.active` })
  const yearsField = useField<unknown>({ path: `${base}.years` })
  const modelsField = useField<unknown>({ path: `${base}.models` })
  const generationsField = useField<unknown>({ path: `${base}.generations` })
  const bodiesField = useField<unknown>({ path: `${base}.bodyStyles` })
  const trimsField = useField<unknown>({ path: `${base}.trims` })
  const enginesField = useField<unknown>({ path: `${base}.engines` })
  const [years, setYears] = useState<Doc[]>([])
  const [models, setModels] = useState<Doc[]>([])
  const [generations, setGenerations] = useState<Doc[]>([])
  const [bodies, setBodies] = useState<Doc[]>([])
  const [trims, setTrims] = useState<Doc[]>([])
  const [engines, setEngines] = useState<Doc[]>([])
  const [detailsOpen, setDetailsOpen] = useState(false)

  useEffect(() => {
    let cancelled = false
    const load = async (url: string) => {
      const response = await fetch(url, { credentials: 'include' })
      const json = await response.json()
      return (json.docs || []) as Doc[]
    }
    Promise.all([
      load('/api/vehicle-years?limit=200&depth=0&pagination=false&sort=year'),
      load('/api/vehicle-model-families?limit=100&depth=0&pagination=false&sort=displayOrder'),
      load('/api/vehicle-generations?limit=200&depth=0&pagination=false&sort=title'),
      load('/api/vehicle-body-styles?limit=100&depth=0&pagination=false'),
      load('/api/vehicle-trims?limit=100&depth=0&pagination=false'),
      load('/api/engine-types?limit=100&depth=0&pagination=false&sort=title'),
    ]).then(([nextYears, nextModels, nextGenerations, nextBodies, nextTrims, nextEngines]) => {
      if (cancelled) return
      setYears(nextYears)
      setModels(nextModels)
      setGenerations(nextGenerations)
      setBodies(nextBodies)
      setTrims(nextTrims)
      setEngines(nextEngines)
    })
    return () => {
      cancelled = true
    }
  }, [])

  const yearIds = selected(yearsField.value)
  const modelIds = selected(modelsField.value)
  const generationIds = selected(generationsField.value)
  const chosenYears = years.filter((item) => yearIds.includes(item.id) && typeof item.year === 'number')

  const visibleModels = useMemo(() => {
    if (chosenYears.length === 0) return []
    return models.filter((model) =>
      generations.some(
        (generation) =>
          idOf(generation.model) === model.id &&
          chosenYears.some((year) => covers(generation, year.year as number)),
      ),
    )
  }, [chosenYears, generations, models])

  const visibleGenerations = useMemo(() => {
    return generations.filter(
      (generation) =>
        modelIds.includes(idOf(generation.model) || -1) &&
        chosenYears.some((year) => covers(generation, year.year as number)),
    )
  }, [chosenYears, generations, modelIds])

  const visibleBodies = bodies.filter((body) =>
    (body.generations || []).some((generation) => generationIds.includes(idOf(generation) || -1)),
  )
  const visibleTrims = trims.filter((trim) =>
    (trim.generations || []).some((generation) => generationIds.includes(idOf(generation) || -1)),
  )
  const visibleEngines = engines.filter((engine) =>
    (engine.generations || []).some((generation) => generationIds.includes(idOf(generation) || -1)),
  )

  const toggle = (
    field: { value: unknown; setValue: (value: number[]) => void },
    id: number,
    extra?: () => void,
  ) => {
    const current = selected(field.value)
    const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id]
    active.setValue(true)
    field.setValue(next)
    extra?.()
  }

  return (
    <div style={{ display: 'grid', gap: '1rem' }}>
      <p>Год, модель и поколение зависят друг от друга. Недопустимое поколение выбрать нельзя.</p>
      <Checklist
        docs={years}
        label="Годы"
        onToggle={(id) => {
          const nextYears = yearIds.includes(id) ? yearIds.filter((item) => item !== id) : [...yearIds, id]
          const yearDocs = years.filter((item) => nextYears.includes(item.id))
          const nextModels = modelIds.filter((modelId) =>
            generations.some(
              (generation) =>
                idOf(generation.model) === modelId &&
                yearDocs.some((year) => typeof year.year === 'number' && covers(generation, year.year)),
            ),
          )
          const nextGenerations = generationIds.filter((generationId) => {
            const generation = generations.find((item) => item.id === generationId)
            return (
              generation &&
              nextModels.includes(idOf(generation.model) || -1) &&
              yearDocs.some((year) => typeof year.year === 'number' && covers(generation, year.year))
            )
          })
          active.setValue(true)
          yearsField.setValue(nextYears)
          modelsField.setValue(nextModels)
          generationsField.setValue(nextGenerations)
        }}
        selectedIds={yearIds}
        title={(doc) => String(doc.year || doc.title)}
      />
      <Checklist
        docs={visibleModels}
        empty="Сначала выберите годы, в которые модель выпускалась."
        label="Модели"
        onToggle={(id) =>
          toggle(modelsField, id, () => {
            const nextModels = modelIds.includes(id) ? modelIds.filter((item) => item !== id) : [...modelIds, id]
            generationsField.setValue(
              generationIds.filter((generationId) => {
                const generation = generations.find((item) => item.id === generationId)
                return generation && nextModels.includes(idOf(generation.model) || -1)
              }),
            )
          })
        }
        selectedIds={modelIds}
        title={(doc) => doc.title || String(doc.id)}
      />
      <Checklist
        docs={visibleGenerations}
        empty="Для выбранных годов и моделей нет проверенных поколений."
        label="Поколения"
        onToggle={(id) => toggle(generationsField, id)}
        selectedIds={generationIds}
        title={(doc) => {
          const range = doc.ongoing ? `${doc.yearFrom}–…` : `${doc.yearFrom}–${doc.yearTo}`
          return `${doc.code} (${range})`
        }}
      />
      <details onToggle={(event) => setDetailsOpen((event.currentTarget as HTMLDetailsElement).open)} open={detailsOpen}>
        <summary>Additional Fitment Details</summary>
        <div style={{ display: 'grid', gap: '1rem', marginTop: '1rem' }}>
          <p>Пустой выбор означает, что деталь не ограничена кузовом, комплектацией или двигателем.</p>
          <Checklist
            docs={visibleBodies}
            empty="Для выбранных поколений кузова не заданы."
            label="Кузов"
            onToggle={(id) => toggle(bodiesField, id)}
            selectedIds={selected(bodiesField.value)}
            title={(doc) => doc.title || String(doc.id)}
          />
          <Checklist
            docs={visibleTrims}
            empty="Для выбранных поколений комплектации не заданы."
            label="Комплектация"
            onToggle={(id) => toggle(trimsField, id)}
            selectedIds={selected(trimsField.value)}
            title={(doc) => doc.title || String(doc.id)}
          />
          <Checklist
            docs={visibleEngines}
            empty="Для выбранных поколений двигатели не привязаны."
            label="Двигатель"
            onToggle={(id) => toggle(enginesField, id)}
            selectedIds={selected(enginesField.value)}
            title={(doc) => doc.title || String(doc.id)}
          />
        </div>
      </details>
    </div>
  )
}

function Checklist({
  docs,
  empty,
  label,
  onToggle,
  selectedIds,
  title,
}: {
  docs: Doc[]
  empty?: string
  label: string
  onToggle: (id: number) => void
  selectedIds: number[]
  title: (doc: Doc) => string
}) {
  return (
    <fieldset style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem 1rem' }}>
      <legend>{label}</legend>
      {docs.length === 0 ? <span>{empty || 'Нет значений.'}</span> : null}
      {docs.map((doc) => (
        <label key={doc.id}>
          <input checked={selectedIds.includes(doc.id)} onChange={() => onToggle(doc.id)} type="checkbox" /> {title(doc)}
        </label>
      ))}
    </fieldset>
  )
}

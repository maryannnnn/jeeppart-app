'use client'

import { useEffect, useMemo, useState } from 'react'
import { useField } from '@payloadcms/ui'

type CategoryDoc = {
  id: number | string
  title?: string | null
  parent?: number | string | { id?: number | string | null } | null
}

function relationId(value: CategoryDoc['parent']): string | null {
  if (value == null || value === '') return null
  if (typeof value === 'number' || typeof value === 'string') return String(value)
  if (typeof value === 'object' && value.id != null) return String(value.id)
  return null
}

function selectedIds(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value
    .map((item) => {
      if (typeof item === 'number' || typeof item === 'string') return String(item)
      if (item && typeof item === 'object' && 'id' in item && item.id != null) return String(item.id)
      return null
    })
    .filter((item): item is string => Boolean(item))
}

export function ProductCategoriesField({ path }: { path?: string }) {
  const { value, setValue } = useField<unknown>({ path: path || 'categories' })
  const [categories, setCategories] = useState<CategoryDoc[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    fetch('/api/categories?limit=500&depth=0&pagination=false&sort=title', {
      credentials: 'include',
    })
      .then((response) => response.json())
      .then((data: { docs?: CategoryDoc[] }) => {
        if (!cancelled) setCategories(data.docs ?? [])
      })
      .catch(() => {
        if (!cancelled) setError('Не удалось загрузить категории.')
      })
    return () => {
      cancelled = true
    }
  }, [])

  const byId = useMemo(() => new Map(categories.map((category) => [String(category.id), category])), [categories])
  const chosen = selectedIds(value)
  const chosenSet = useMemo(() => new Set(chosen), [chosen])
  const roots = categories.filter((category) => !relationId(category.parent))

  const rootOf = (category: CategoryDoc) => {
    const seen = new Set<string>()
    let current: CategoryDoc | undefined = category
    while (current && relationId(current.parent)) {
      const id = String(current.id)
      if (seen.has(id)) return null
      seen.add(id)
      current = byId.get(relationId(current.parent) ?? '')
    }
    return current ? String(current.id) : null
  }

  const selectedRoots = roots.filter((category) => chosenSet.has(String(category.id))).map((category) => String(category.id))
  const children = categories.filter((category) => {
    if (!relationId(category.parent)) return false
    const root = rootOf(category)
    return root != null && selectedRoots.includes(root)
  })

  const write = (next: string[]) => {
    const numeric = next.map((id) => {
      const original = byId.get(id)?.id ?? id
      return typeof original === 'number' || /^\d+$/.test(String(original)) ? Number(original) : original
    })
    setValue(numeric)
  }

  const toggleRoot = (id: string) => {
    if (chosenSet.has(id)) {
      const remaining = chosen.filter((item) => {
        if (item === id) return false
        const category = byId.get(item)
        return category ? rootOf(category) !== id : true
      })
      write(remaining)
      return
    }
    write([...chosen, id])
  }

  const toggleChild = (id: string) => {
    write(chosenSet.has(id) ? chosen.filter((item) => item !== id) : [...chosen, id])
  }

  return (
    <div className="field-type">
      <p style={{ marginBottom: '0.75rem' }}>
        Сначала выберите категории. Подкатегории ниже принадлежат только им. Один товар может входить в несколько
        категорий и несколько подкатегорий.
      </p>
      {error ? <p>{error}</p> : null}
      <fieldset style={{ border: 0, margin: 0, padding: 0 }}>
        <legend style={{ fontWeight: 700, marginBottom: '0.4rem' }}>Категории</legend>
        <div style={{ display: 'grid', gap: '0.35rem' }}>
          {roots.map((category) => (
            <label key={String(category.id)} style={{ display: 'flex', gap: '0.45rem' }}>
              <input
                checked={chosenSet.has(String(category.id))}
                type="checkbox"
                onChange={() => toggleRoot(String(category.id))}
              />
              <span>{category.title}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset style={{ border: 0, margin: '1rem 0 0', padding: 0 }}>
        <legend style={{ fontWeight: 700, marginBottom: '0.4rem' }}>Подкатегории</legend>
        {selectedRoots.length === 0 ? (
          <p>Выберите хотя бы одну категорию.</p>
        ) : children.length === 0 ? (
          <p>У выбранных категорий пока нет подкатегорий.</p>
        ) : (
          <div style={{ display: 'grid', gap: '0.35rem' }}>
            {children.map((category) => (
              <label key={String(category.id)} style={{ display: 'flex', gap: '0.45rem' }}>
                <input
                  checked={chosenSet.has(String(category.id))}
                  type="checkbox"
                  onChange={() => toggleChild(String(category.id))}
                />
                <span>{category.title}</span>
              </label>
            ))}
          </div>
        )}
      </fieldset>
    </div>
  )
}

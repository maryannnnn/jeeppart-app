'use client'

import { useState } from 'react'
import { useField } from '@payloadcms/ui'

type CrossNumber = {
  number?: string | null
  id?: string | null
}

function readNumbers(value: unknown): CrossNumber[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((item) => {
    if (!item || typeof item !== 'object' || !('number' in item)) return []
    const number = String(item.number ?? '').trim()
    if (!number) return []
    return [{ number, id: 'id' in item && item.id != null ? String(item.id) : undefined }]
  })
}

function splitBulk(value: string): string[] {
  return value
    .split(/\r?\n|[,;]/)
    .map((item) => item.trim())
    .filter(Boolean)
}

export function CrossReferenceNumbersField({ path }: { path?: string }) {
  const { value, setValue } = useField<unknown>({ path: path || 'crossReferenceNumbers' })
  const [draft, setDraft] = useState('')
  const [bulk, setBulk] = useState('')
  const items = readNumbers(value)

  const write = (next: CrossNumber[]) => {
    setValue(next.map((item) => ({ ...(item.id ? { id: item.id } : {}), number: item.number })))
  }

  const add = (numbers: string[]) => {
    const seen = new Set(items.map((item) => item.number?.toLowerCase()))
    const next = [...items]
    for (const number of numbers) {
      const key = number.toLowerCase()
      if (seen.has(key)) continue
      seen.add(key)
      next.push({ number })
    }
    write(next)
  }

  const addDraft = () => {
    const number = draft.trim()
    if (!number) return
    add([number])
    setDraft('')
  }

  const addBulk = () => {
    const numbers = splitBulk(bulk)
    if (numbers.length === 0) return
    add(numbers)
    setBulk('')
  }

  return (
    <div className="field-type">
      <p style={{ fontWeight: 600, marginBottom: '0.35rem' }}>Кросс-номера и аналоги</p>
      <p style={{ marginTop: 0, marginBottom: '0.75rem' }}>
        Каждый номер хранится отдельно. Добавленные номера стоят в одну строку.
      </p>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: '0.4rem',
          minHeight: '2.6rem',
          padding: '0.4rem',
          border: '1px solid var(--theme-elevation-150)',
          borderRadius: '4px',
        }}
      >
        {items.map((item, index) => (
          <span
            key={`${item.number}-${index}`}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              borderRadius: '999px',
              background: 'var(--theme-elevation-100)',
              padding: '0.15rem 0.5rem',
              fontFamily: 'ui-monospace, monospace',
              whiteSpace: 'nowrap',
            }}
          >
            {item.number}
            <button
              type="button"
              aria-label={`Удалить ${item.number}`}
              onClick={() => write(items.filter((_, itemIndex) => itemIndex !== index))}
              style={{ border: 0, background: 'transparent', cursor: 'pointer', lineHeight: 1 }}
            >
              ×
            </button>
          </span>
        ))}
        <input
          value={draft}
          placeholder={items.length === 0 ? 'Номер' : 'Ещё номер'}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== 'Enter') return
            event.preventDefault()
            addDraft()
          }}
          style={{ flex: '1 1 8rem', minWidth: '8rem', border: 0, background: 'transparent' }}
        />
        <button type="button" onClick={addDraft}>
          Добавить
        </button>
      </div>
      <label style={{ display: 'grid', gap: '0.35rem', marginTop: '0.9rem' }}>
        <span>Добавить столбиком</span>
        <textarea
          value={bulk}
          rows={5}
          placeholder={'68638526AB\n68251595AC\nBIL-24-285642'}
          onChange={(event) => setBulk(event.target.value)}
        />
      </label>
      <button type="button" style={{ marginTop: '0.5rem' }} onClick={addBulk}>
        Добавить столбик
      </button>
    </div>
  )
}

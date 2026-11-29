'use client'

import { familiesForYear, generationsFor, yearsLabel } from '@/components/storefront/catalog'
import { useStorefront } from '@/components/storefront/storefront-context'
import { Button } from '@/design-system'

type VehicleSelectorProps = {
  idPrefix: string
  layout?: 'stack' | 'bar'
  onApply?: () => void
}

export function VehicleSelector({ idPrefix, layout = 'stack', onApply }: VehicleSelectorProps) {
  const { applyDraft, draft, fitment, setDraft } = useStorefront()
  const families = familiesForYear(fitment, draft.year)
  const generations = generationsFor(fitment, draft.year, draft.familyId)
  const family = families.find((item) => item.id === draft.familyId) ?? families[0]
  const generation = generations.find((item) => item.id === draft.generationId) ?? generations[0]

  return (
    <form
      className={layout === 'bar' ? 'ds-fitment-form' : 'grid gap-3'}
      onSubmit={(event) => {
        event.preventDefault()
        applyDraft()
        onApply?.()
      }}
    >
      <label className="grid gap-1">
        <span className="ds-label-text">Год</span>
        <select
          className="ds-select"
          id={`${idPrefix}-year`}
          onChange={(event) => setDraft({ year: Number(event.target.value) })}
          value={draft.year}
        >
          {fitment.years.map((year) => (
            <option key={year} value={year}>
              {year}
            </option>
          ))}
        </select>
      </label>
      <label className="grid gap-1">
        <span className="ds-label-text">Модель</span>
        <select
          className="ds-select"
          id={`${idPrefix}-model`}
          onChange={(event) => setDraft({ familyId: Number(event.target.value) })}
          value={family?.id ?? ''}
        >
          {families.map((item) => (
            <option key={item.id} value={item.id}>
              {item.title}
            </option>
          ))}
        </select>
      </label>
      <label className="grid gap-1">
        <span className="ds-label-text">Поколение</span>
        <select
          className="ds-select"
          id={`${idPrefix}-generation`}
          onChange={(event) => setDraft({ generationId: Number(event.target.value) })}
          value={generation?.id ?? ''}
        >
          {generations.map((item) => (
            <option key={item.id} value={item.id}>
              {item.generation || item.title} ({yearsLabel(item)})
            </option>
          ))}
        </select>
      </label>
      <Button className="w-full" disabled={!generation} type="submit">
        Найти
      </Button>
    </form>
  )
}

export function GarageDialog() {
  const { garage, garageOpen, resetGarage, setGarageOpen } = useStorefront()
  if (!garageOpen) return null

  return (
    <div className="ds-overlay flex items-end justify-center p-4 sm:items-center">
      <button aria-label="Закрыть выбор автомобиля" className="absolute inset-0" onClick={() => setGarageOpen(false)} type="button" />
      <div aria-labelledby="garage-title" aria-modal="true" className="ds-modal relative z-10 w-full max-w-lg p-5" role="dialog">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="ds-h3" id="garage-title">
              Мой гараж
            </h2>
            <p className="ds-caption mt-1">Год, модель и поколение — только те, для которых в каталоге есть запчасти.</p>
          </div>
          <button className="ds-btn ds-btn-ghost" onClick={() => setGarageOpen(false)} type="button">
            Закрыть
          </button>
        </div>
        <VehicleSelector idPrefix="garage" />
        {garage ? (
          <button className="ds-btn ds-btn-secondary mt-3 w-full" onClick={resetGarage} type="button">
            Сбросить выбранный автомобиль
          </button>
        ) : null}
      </div>
    </div>
  )
}

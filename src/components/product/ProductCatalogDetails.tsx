import type { Product } from '@/payload-types'

import { describeFitments } from '@/utilities/fitment-display'

function titles(value?: Array<number | { title?: string | null }> | null): string[] {
  if (!value) return []
  return value.flatMap((item) => (typeof item === 'object' && item?.title ? [item.title] : []))
}

function yearsFromModels(product: Product): string[] {
  const years = new Set<string>()
  for (const model of product.compatibleVehicleModels ?? []) {
    if (typeof model !== 'object' || !model.years) continue
    for (const year of model.years) {
      if (typeof year === 'object' && year.title) years.add(year.title)
    }
  }
  return [...years].sort()
}

export function ProductCatalogDetails({ product }: { product: Product }) {
  const analogs = (product.crossReferenceNumbers ?? [])
    .map((item) => item.number)
    .filter(Boolean)
  const facts = [
    ['Артикул', product.shopArticle],
    ['Оригинальный номер', product.oemNumber],
    ['Номер производителя', product.manufacturerPartNumber],
    ['Категории', titles(product.categories).join(', ')],
    ['Марка', typeof product.vehicleMake === 'object' ? product.vehicleMake?.title : ''],
    ['Модели', titles(product.compatibleVehicleModels).join(', ')],
    ['Годы выпуска', yearsFromModels(product).join(', ')],
    ['Двигатели', titles(product.engineTypes).join(', ')],
  ].filter(([, value]) => Boolean(value))
  const questions = product.faq ?? []
  const compatibility = describeFitments(product.fitments)

  return (
    <div className="container grid gap-10 pb-12">
      {facts.length > 0 || analogs.length > 0 ? (
        <section className="grid gap-3">
          <h2 className="text-2xl font-semibold">Характеристики</h2>
          <dl className="grid gap-2">
            {facts.map(([label, value]) => (
              <div className="grid gap-1 border-b py-2 sm:grid-cols-[14rem_1fr]" key={label}>
                <dt className="text-sm text-neutral-500">{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
            {analogs.length > 0 ? (
              <div className="grid gap-1 border-b py-2 sm:grid-cols-[14rem_1fr]">
                <dt className="text-sm text-neutral-500">Аналоги</dt>
                <dd className="flex flex-nowrap gap-x-3 overflow-x-auto font-mono">
                  {analogs.map((number) => (
                    <span className="whitespace-nowrap" key={number}>
                      {number}
                    </span>
                  ))}
                </dd>
              </div>
            ) : null}
          </dl>
        </section>
      ) : null}

      {compatibility.rows.length > 0 ? (
        <section className="grid gap-3">
          <h2 className="text-2xl font-semibold">Совместимость</h2>
          <dl className="grid gap-2">
            {compatibility.rows.map((row) => (
              <div className="grid gap-1 border-b py-2 sm:grid-cols-[14rem_1fr]" key={row.label}>
                <dt className="text-sm text-neutral-500">{row.label}</dt>
                <dd>{row.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      ) : null}

      {questions.length > 0 ? (
        <section className="grid gap-3">
          <h2 className="text-2xl font-semibold">Вопросы и ответы</h2>
          <div className="grid gap-2">
            {questions.map((item) => (
              <details className="rounded-md border px-4 py-3" key={item.id || item.question}>
                <summary className="cursor-pointer font-medium">{item.question}</summary>
                <p className="pt-2 whitespace-pre-wrap">{item.answer}</p>
              </details>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  )
}

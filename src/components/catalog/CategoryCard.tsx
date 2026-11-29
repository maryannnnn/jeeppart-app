import Link from 'next/link'
import React from 'react'

import { Media } from '@/components/Media'
import type { Category, Media as MediaType } from '@/payload-types'

type Props = {
  category: Category
  href: string
}

function categoryImage(category: Category): MediaType | null {
  if (!category.image || typeof category.image === 'number') return null
  return category.image
}

export function CategoryCard({ category, href }: Props) {
  const image = categoryImage(category)
  const description = category.description?.trim()

  return (
    <Link className="ds-card flex h-full flex-col rounded-[var(--ds-radius-lg)] p-4" href={href}>
      {image ? (
        <Media
          className="relative mb-4 aspect-[4/3] overflow-hidden rounded-xl bg-primary-foreground"
          imgClassName="h-full w-full object-cover"
          resource={image}
        />
      ) : (
        <div className="mb-4 flex aspect-[4/3] items-center justify-center rounded-xl bg-primary/5 text-sm text-neutral-500">
          {category.title}
        </div>
      )}
      <h3 className="ds-h4">{category.title}</h3>
      {description ? <p className="ds-caption mt-2">{description}</p> : null}
    </Link>
  )
}

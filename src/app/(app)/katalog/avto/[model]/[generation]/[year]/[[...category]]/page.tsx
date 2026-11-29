import { VehicleCatalog } from '@/components/storefront/VehicleCatalog'
import { allowedVehicleSort, loadVehicleShop } from '@/utilities/vehicle-shop'
import configPromise from '@payload-config'
import type { Metadata } from 'next'
import { getPayload } from 'payload'
import { notFound } from 'next/navigation'
import React from 'react'

export const dynamic = 'force-dynamic'

type Args = {
  params: Promise<{
    category?: string[]
    generation: string
    model: string
    year: string
  }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

function one(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value
}

export async function generateMetadata({ params }: Args): Promise<Metadata> {
  const { generation, model, year } = await params
  return {
    description: `Запчасти для Jeep ${model} ${generation.toUpperCase()} ${year}`,
    title: `Jeep ${model} ${generation.toUpperCase()} ${year}`,
  }
}

export default async function VehicleCatalogPage({ params, searchParams }: Args) {
  const [{ category, generation, model, year }, query] = await Promise.all([params, searchParams])
  const payload = await getPayload({ config: configPromise })
  const shop = await loadVehicleShop(payload, {
    category,
    generation,
    model,
    q: one(query.q),
    sort: allowedVehicleSort(one(query.sort)),
    year,
  })
  if (!shop) notFound()
  return <VehicleCatalog shop={shop} />
}

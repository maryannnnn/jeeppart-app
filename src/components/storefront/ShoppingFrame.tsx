'use client'

import type { ReactNode } from 'react'

import { CartDrawer } from '@/components/storefront/CartDrawer'
import type { FitmentData } from '@/components/storefront/catalog'
import { GarageDialog } from '@/components/storefront/VehicleSelector'
import { MobileNavigation } from '@/components/storefront/MobileNavigation'
import { SiteFooter } from '@/components/storefront/SiteFooter'
import { SiteHeader } from '@/components/storefront/SiteHeader'
import { StorefrontProvider, useStorefront } from '@/components/storefront/storefront-context'
import { ThemePreviewToolbar } from '@/components/storefront/ThemePreviewToolbar'
import { ToastNotifications } from '@/components/storefront/ToastNotifications'
import { ThemeScope } from '@/design-system'

function Frame({ children }: { children: ReactNode }) {
  const { theme } = useStorefront()

  return (
    <ThemeScope className="flex min-h-screen flex-col" theme={theme}>
      <div className="ds-sticky-top">
        <ThemePreviewToolbar />
        <SiteHeader />
      </div>
      <main className="flex-1">{children}</main>
      <SiteFooter />
      <MobileNavigation />
      <GarageDialog />
      <CartDrawer />
      <ToastNotifications />
    </ThemeScope>
  )
}

export function ShoppingFrame({
  children,
  fitment,
}: {
  children: ReactNode
  fitment: FitmentData
}) {
  return (
    <StorefrontProvider fitment={fitment} products={[]}>
      <Frame>{children}</Frame>
    </StorefrontProvider>
  )
}

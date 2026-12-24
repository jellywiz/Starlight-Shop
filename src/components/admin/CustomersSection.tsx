import type { ServerProps } from 'payload'
import React from 'react'

import { CustomersSectionSwitch } from './CustomersSectionSwitch'

/**
 * Above the Happy customers list: the switch that shows or hides the whole section on the
 * website (`showCustomers` in the shop settings). Server component, so the switch is right
 * from the first paint.
 */
export async function CustomersSection({ payload }: Pick<ServerProps, 'payload'>) {
  const [settings, active] = await Promise.all([
    payload.findGlobal({ slug: 'shop-settings', depth: 0, overrideAccess: true }),
    payload.count({
      collection: 'customers',
      where: { isActive: { equals: true } },
      overrideAccess: true,
    }),
  ])
  return (
    <CustomersSectionSwitch
      shown={settings.showCustomers !== false}
      empty={active.totalDocs === 0}
    />
  )
}

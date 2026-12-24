'use client'

import { useConfig } from '@payloadcms/ui'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import React from 'react'

import { useAdminText } from './useAdminText'

type FilterTab = {
  id: 'all' | 'drafts' | 'unavailable' | 'featured' | 'sale'
  labelKey:
    | 'products.filters.all'
    | 'products.filters.drafts'
    | 'products.filters.unavailable'
    | 'products.filters.featured'
    | 'products.filters.sale'
  query: string
  matches: (params: URLSearchParams) => boolean
}

const TABS: readonly FilterTab[] = [
  {
    id: 'all',
    labelKey: 'products.filters.all',
    query: '',
    matches: (params) =>
      !params.get('where[_status][equals]') &&
      !params.get('where[isAvailable][equals]') &&
      !params.get('where[featured][equals]') &&
      !params.get('where[oldPriceIqd][exists]'),
  },
  {
    id: 'drafts',
    labelKey: 'products.filters.drafts',
    query: '?where[_status][equals]=draft',
    matches: (params) => params.get('where[_status][equals]') === 'draft',
  },
  {
    id: 'unavailable',
    labelKey: 'products.filters.unavailable',
    query: '?where[isAvailable][equals]=false',
    matches: (params) => params.get('where[isAvailable][equals]') === 'false',
  },
  {
    id: 'featured',
    labelKey: 'products.filters.featured',
    query: '?where[featured][equals]=true',
    matches: (params) => params.get('where[featured][equals]') === 'true',
  },
  {
    id: 'sale',
    labelKey: 'products.filters.sale',
    query: '?where[oldPriceIqd][exists]=true',
    matches: (params) => params.get('where[oldPriceIqd][exists]') === 'true',
  },
]

/**
 * One-tap filter pills above the Products list (All · Drafts · Unavailable · Featured · On sale)
 * so the owner can narrow the list on an iPad without building Payload `where` filters.
 */
export function ProductFilterTabs() {
  const { t } = useAdminText()
  const {
    config: {
      routes: { admin },
    },
  } = useConfig()
  const searchParams = useSearchParams()
  const base = `${admin}/collections/products`

  return (
    <nav
      className="sl-filter-tabs"
      aria-label={t('products.filters.label')}
      data-testid="product-filter-tabs"
    >
      {TABS.map((tab) => {
        const active = tab.matches(searchParams)
        return (
          <Link
            key={tab.id}
            href={`${base}${tab.query}`}
            aria-current={active ? 'page' : undefined}
            className={`sl-filter-tabs__pill${active ? ' sl-filter-tabs__pill--active' : ''}`}
          >
            {t(tab.labelKey)}
          </Link>
        )
      })}
    </nav>
  )
}

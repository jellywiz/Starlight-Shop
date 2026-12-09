'use client'

import { useDocumentInfo, useFormFields } from '@payloadcms/ui'
import React, { useEffect, useState } from 'react'

import { FEATURED_ON_HOME } from '@/lib/catalog/featured'

import { useApiBase } from './aiClient'
import { useAdminText } from './useAdminText'

/**
 * Under Featured: how many of the home page's places are used. The home page shows only
 * the newest FEATURED_ON_HOME featured pieces, so featuring more quietly hid the oldest
 * (P3-11); now she sees it before saving.
 */
export function FeaturedPlaces() {
  const { t } = useAdminText()
  const { serverURL, api } = useApiBase()
  const { id } = useDocumentInfo()
  const featured = useFormFields(([fields]) => fields.featured?.value === true)
  // Published featured pieces other than this one.
  const [others, setOthers] = useState<number | null>(null)

  useEffect(() => {
    const query = new URLSearchParams({
      'where[and][0][featured][equals]': 'true',
      'where[and][1][_status][equals]': 'published',
    })
    if (id !== undefined && id !== null) {
      query.set('where[and][2][id][not_equals]', String(id))
    }
    let cancelled = false
    fetch(`${serverURL}${api}/products/count?${query}`, { credentials: 'include' })
      .then((response) => (response.ok ? response.json() : null))
      .then((body: { totalDocs?: number } | null) => {
        if (!cancelled && typeof body?.totalDocs === 'number') {
          setOthers(body.totalDocs)
        }
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [serverURL, api, id])

  if (others === null) {
    return null
  }
  const used = others + (featured ? 1 : 0)
  const vars = { used, places: FEATURED_ON_HOME }
  const message = featured
    ? used > FEATURED_ON_HOME
      ? t('featured.tooMany', vars)
      : t('featured.used', vars)
    : others >= FEATURED_ON_HOME
      ? t('featured.full', { places: FEATURED_ON_HOME })
      : t('featured.free', { used: others, places: FEATURED_ON_HOME })
  const warn = featured ? used > FEATURED_ON_HOME : others >= FEATURED_ON_HOME

  return (
    <p
      className={`sl-featured-places${warn ? ' sl-featured-places--warn' : ''}`}
      data-testid="featured-places"
      role="status"
    >
      {message}
    </p>
  )
}

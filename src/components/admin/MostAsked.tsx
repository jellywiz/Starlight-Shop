import Link from 'next/link'
import type { Payload } from 'payload'
import React from 'react'

import { type AdminKey, type AdminLanguage, adminCount, adminText } from '@/i18n/admin'
import { adminThumb, type MediaLike, relationIdOf } from '@/lib/admin-media'
import {
  daysAgo,
  ENQUIRY_TAPS_SLUG,
  MOST_ASKED_DAYS,
  MOST_ASKED_SHOWN,
  totalsByProduct,
} from '@/lib/enquiries'

/**
 * "Most asked about" on the admin home: the pieces whose "Enquire on Instagram" was tapped
 * most in the last 30 days (src/lib/enquiries.ts). Shown once anything has been asked.
 */
export async function MostAsked({
  payload,
  lang,
  admin,
}: {
  payload: Payload
  lang: AdminLanguage
  admin: string
}) {
  const t = (key: AdminKey, vars?: Record<string, number | string>) => adminText(lang, key, vars)
  const rows = await payload
    .find({
      collection: ENQUIRY_TAPS_SLUG,
      where: { day: { greater_than_equal: daysAgo(MOST_ASKED_DAYS - 1) } },
      depth: 0,
      limit: 0,
      pagination: false,
      overrideAccess: true,
      select: { product: true, count: true },
    })
    .then((r) => r.docs)
    .catch(() => null)
  if (!rows) {
    return null
  }
  const top = totalsByProduct(rows).slice(0, MOST_ASKED_SHOWN)
  if (top.length === 0) {
    return null
  }

  const products = await payload
    .find({
      collection: 'products',
      where: { id: { in: top.map((row) => row.id) } },
      depth: 0,
      limit: top.length,
      pagination: false,
      overrideAccess: true,
      select: { adminTitle: true, photos: true, isAvailable: true },
    })
    .then((r) => r.docs)
    .catch(() => [])
  const byId = new Map(products.map((p) => [String(p.id), p]))
  const coverIds = products
    .map((p) => relationIdOf(Array.isArray(p.photos) ? p.photos[0] : null))
    .filter((id) => id !== null)
  const covers = new Map<string, MediaLike>()
  if (coverIds.length) {
    const found = await payload
      .find({
        collection: 'media',
        where: { id: { in: coverIds } },
        limit: coverIds.length,
        depth: 0,
        overrideAccess: true,
      })
      .catch(() => ({ docs: [] as MediaLike[] }))
    for (const m of found.docs) {
      covers.set(String(m.id), m as MediaLike)
    }
  }

  const listed = top.filter((row) => byId.has(row.id))
  if (listed.length === 0) {
    return null
  }

  return (
    <section className="sl-attention sl-most-asked" aria-labelledby="sl-most-asked-title">
      <h2 id="sl-most-asked-title" className="sl-attention__title">
        {t('mostAsked.title')}
      </h2>
      <p className="sl-attention__clear">{t('mostAsked.help', { days: MOST_ASKED_DAYS })}</p>
      <div className="sl-attention__group">
        <ol className="sl-attention__list">
          {listed.map((row) => {
            const product = byId.get(row.id)!
            const cover = relationIdOf(Array.isArray(product.photos) ? product.photos[0] : null)
            const thumb =
              cover === null ? null : (adminThumb(covers.get(String(cover)))?.src ?? null)
            return (
              <li key={row.id} className="sl-attention__item">
                <Link
                  className="sl-attention__row"
                  href={`${admin}/collections/products/${encodeURIComponent(row.id)}`}
                  prefetch={false}
                >
                  <span className="sl-thumb sl-attention__thumb" aria-hidden="true">
                    {thumb ? (
                      // eslint-disable-next-line @next/next/no-img-element -- admin thumbnail from storage
                      <img src={thumb} alt="" loading="lazy" decoding="async" />
                    ) : null}
                  </span>
                  <span className="sl-attention__text">
                    <span className="sl-attention__name">
                      {product.adminTitle?.trim() || t('products.untitled')}
                    </span>
                    <span className="sl-attention__note">
                      {[
                        adminCount(lang, 'mostAsked.count', row.count),
                        product.isAvailable === false ? t('mostAsked.unavailable') : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ol>
      </div>
    </section>
  )
}

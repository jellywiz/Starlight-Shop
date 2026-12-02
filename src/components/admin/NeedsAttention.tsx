import Link from 'next/link'
import type { Payload } from 'payload'
import React from 'react'

import {
  type AdminKey,
  type AdminLanguage,
  adminCount,
  adminText,
  type CountedKey,
} from '@/i18n/admin'
import { adminThumb, type MediaLike, relationIdOf } from '@/lib/admin-media'
import { publicationChecklist, type PublicationValues } from '@/lib/catalog/publication'

import { AvailableSwitchCell } from './QuickSwitchCell'

/** How many pieces each group lists; "See all" opens the full list. */
const SHOWN = 5

type ProductData = PublicationValues & {
  adminTitle?: string | null
  photos?: unknown
  updatedAt?: string | null
  _status?: string | null
}

type Row = {
  id: number | string
  title: string
  note: string
  thumb: string | null
  /** Unavailable pieces get the one-tap Available switch beside them (A9). */
  availableSwitch?: boolean
}

/**
 * "Needs attention" on the admin home (A10): what is not on the site yet (with what it
 * still needs), live pieces with unpublished changes, pieces shown as Unavailable, and the
 * latest edits, each a tap away. Server component; a handful of small queries per visit.
 */
export async function NeedsAttention({
  payload,
  lang,
  admin,
}: {
  payload: Payload
  lang: AdminLanguage
  admin: string
}) {
  const t = (key: AdminKey, vars?: Record<string, number | string>) => adminText(lang, key, vars)
  const products = `${admin}/collections/products`

  const data = await Promise.all([
    // Latest saved version of every product whose latest save is a draft.
    payload.findVersions({
      collection: 'products',
      where: {
        and: [{ latest: { equals: true } }, { 'version._status': { equals: 'draft' } }],
      },
      sort: '-updatedAt',
      limit: SHOWN,
      depth: 0,
      overrideAccess: true,
    }),
    payload.find({
      collection: 'products',
      where: {
        and: [{ _status: { equals: 'published' } }, { isAvailable: { equals: false } }],
      },
      sort: '-updatedAt',
      limit: SHOWN,
      depth: 0,
      overrideAccess: true,
      select: { adminTitle: true, photos: true, updatedAt: true },
    }),
    payload.findVersions({
      collection: 'products',
      where: { latest: { equals: true } },
      sort: '-updatedAt',
      limit: SHOWN,
      depth: 0,
      overrideAccess: true,
    }),
  ]).catch(() => null)

  if (!data) {
    return null
  }
  const [drafts, unavailable, recent] = data

  // Which of the drafts are edits of a piece that is already on the site.
  const draftParents = drafts.docs.map((v) => relationIdOf(v.parent)).filter((id) => id !== null)
  const liveParents = new Set(
    draftParents.length
      ? (
          await payload
            .find({
              collection: 'products',
              where: {
                and: [{ id: { in: draftParents } }, { _status: { equals: 'published' } }],
              },
              limit: draftParents.length,
              depth: 0,
              overrideAccess: true,
              select: { _status: true },
            })
            .catch(() => ({ docs: [] as { id: number | string }[] }))
        ).docs.map((d) => String(d.id))
      : [],
  )

  // Cover photos for every listed piece, in one query.
  const all: { id: number | string; data: ProductData }[] = [
    ...drafts.docs.map((v) => ({
      id: relationIdOf(v.parent) ?? v.id,
      data: v.version as ProductData,
    })),
    ...unavailable.docs.map((d) => ({ id: d.id, data: d as ProductData })),
    ...recent.docs.map((v) => ({
      id: relationIdOf(v.parent) ?? v.id,
      data: v.version as ProductData,
    })),
  ]
  const coverOf = (d: ProductData) => relationIdOf(Array.isArray(d.photos) ? d.photos[0] : null)
  const coverIds = [...new Set(all.map((p) => coverOf(p.data)).filter((id) => id !== null))]
  const covers = new Map<string, MediaLike>()
  if (coverIds.length) {
    const found = await payload
      .find({
        collection: 'media',
        where: { id: { in: coverIds } },
        limit: coverIds.length,
        depth: 0,
        overrideAccess: true,
        // No `select`: with cloud storage the address is built on read from the file name
        // and folder, so a narrowed read returns a placeholder address that does not load.
      })
      .catch(() => ({ docs: [] as MediaLike[] }))
    for (const m of found.docs) {
      covers.set(String(m.id), m as MediaLike)
    }
  }
  const thumbOf = (d: ProductData) => {
    const id = coverOf(d)
    return id === null ? null : (adminThumb(covers.get(String(id)))?.src ?? null)
  }
  const titleOf = (d: ProductData) =>
    typeof d.adminTitle === 'string' && d.adminTitle.trim() ? d.adminTitle : t('products.untitled')

  const draftRows: Row[] = drafts.docs.map((v) => {
    const id = relationIdOf(v.parent) ?? v.id
    const d = v.version as ProductData
    const missing = publicationChecklist(d, lang).filter((c) => !c.ok)
    const live = liveParents.has(String(id))
    return {
      id,
      title: titleOf(d),
      note: [
        live ? t('attention.liveWithChanges') : t('attention.notOnSite'),
        missing.length
          ? t('attention.needs', {
              items: missing.map((c) => c.label).join(t('common.listSeparator')),
            })
          : t('attention.ready'),
      ].join(' · '),
      thumb: thumbOf(d),
    }
  })
  const unavailableRows: Row[] = unavailable.docs.map((d) => ({
    id: d.id,
    title: titleOf(d as ProductData),
    note: ago(lang, (d as ProductData).updatedAt),
    thumb: thumbOf(d as ProductData),
    availableSwitch: true,
  }))
  const recentRows: Row[] = recent.docs.map((v) => {
    const d = v.version as ProductData
    return {
      id: relationIdOf(v.parent) ?? v.id,
      title: titleOf(d),
      note: [
        d._status === 'published' ? t('attention.published') : t('attention.draft'),
        ago(lang, v.updatedAt),
      ].join(' · '),
      thumb: thumbOf(d),
    }
  })

  const nothing = drafts.totalDocs === 0 && unavailable.totalDocs === 0

  return (
    <section className="sl-attention" aria-labelledby="sl-attention-title">
      <h2 id="sl-attention-title" className="sl-attention__title">
        {t('attention.title')}
      </h2>
      {nothing ? <p className="sl-attention__clear">{t('attention.allClear')}</p> : null}
      <div className="sl-attention__groups">
        {drafts.totalDocs > 0 ? (
          <Group
            lang={lang}
            title={t('attention.drafts')}
            countKey="attention.draftsCount"
            total={drafts.totalDocs}
            rows={draftRows}
            products={products}
            seeAll={`${products}?where[_status][equals]=draft`}
            seeAllLabel={t('attention.seeAll')}
            tone="draft"
          />
        ) : null}
        {unavailable.totalDocs > 0 ? (
          <Group
            lang={lang}
            title={t('attention.unavailable')}
            countKey="attention.unavailableCount"
            total={unavailable.totalDocs}
            rows={unavailableRows}
            products={products}
            seeAll={`${products}?where[isAvailable][equals]=false`}
            seeAllLabel={t('attention.seeAll')}
            tone="muted"
          />
        ) : null}
        {recent.totalDocs > 0 ? (
          <Group
            lang={lang}
            title={t('attention.recent')}
            rows={recentRows}
            products={products}
            seeAll={products}
            seeAllLabel={t('attention.allProducts')}
          />
        ) : null}
      </div>
    </section>
  )
}

function Group({
  lang,
  title,
  countKey,
  total,
  rows,
  products,
  seeAll,
  seeAllLabel,
  tone,
}: {
  lang: AdminLanguage
  title: string
  countKey?: CountedKey
  total?: number
  rows: Row[]
  products: string
  seeAll: string
  seeAllLabel: string
  tone?: 'draft' | 'muted'
}) {
  return (
    <div className={`sl-attention__group${tone ? ` sl-attention__group--${tone}` : ''}`}>
      <div className="sl-attention__head">
        <h3 className="sl-attention__group-title">{title}</h3>
        {countKey && total !== undefined ? (
          <span className="sl-attention__count">
            {adminCount(lang, countKey, total, { count: total.toLocaleString('en-US') })}
          </span>
        ) : null}
      </div>
      <ul className="sl-attention__list">
        {rows.map((row) => (
          <li key={String(row.id)} className="sl-attention__item">
            <Link
              className="sl-attention__row"
              href={`${products}/${encodeURIComponent(String(row.id))}`}
              prefetch={false}
            >
              <span className="sl-thumb sl-attention__thumb" aria-hidden="true">
                {row.thumb ? (
                  // eslint-disable-next-line @next/next/no-img-element -- admin thumbnail from storage
                  <img src={row.thumb} alt="" loading="lazy" decoding="async" />
                ) : null}
              </span>
              <span className="sl-attention__text">
                <span className="sl-attention__name">{row.title}</span>
                <span className="sl-attention__note">{row.note}</span>
              </span>
            </Link>
            {row.availableSwitch ? (
              <AvailableSwitchCell
                cellData={false}
                rowData={{ id: row.id, adminTitle: row.title }}
                {...SWITCH_PROPS}
              />
            ) : null}
          </li>
        ))}
      </ul>
      {total === undefined || total > rows.length || !countKey ? (
        <Link className="sl-attention__all" href={seeAll} prefetch={false}>
          {seeAllLabel}
        </Link>
      ) : null}
    </div>
  )
}

/** The list-cell props the switch does not use outside a list. */
const SWITCH_PROPS = {
  collectionSlug: 'products',
  field: { name: 'isAvailable', type: 'checkbox' },
} as unknown as Omit<React.ComponentProps<typeof AvailableSwitchCell>, 'cellData' | 'rowData'>

/** "5 minutes ago", "Yesterday", or a date, in the admin language. */
function ago(lang: AdminLanguage, iso: string | null | undefined): string {
  if (!iso) {
    return ''
  }
  const then = new Date(iso)
  const minutes = Math.round((Date.now() - then.getTime()) / 60000)
  if (Number.isNaN(minutes)) {
    return ''
  }
  if (minutes < 1) {
    return adminText(lang, 'time.justNow')
  }
  if (minutes < 60) {
    return adminCount(lang, 'time.minutesAgo', minutes)
  }
  const hours = Math.round(minutes / 60)
  if (hours < 24) {
    return adminCount(lang, 'time.hoursAgo', hours)
  }
  const days = Math.round(hours / 24)
  if (days < 7) {
    return adminCount(lang, 'time.daysAgo', days)
  }
  return then.toLocaleDateString(lang === 'en' ? 'en-GB' : lang, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

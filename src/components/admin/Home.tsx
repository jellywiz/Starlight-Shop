import Link from 'next/link'
import type { AdminViewServerProps, Where } from 'payload'
import React from 'react'

import { type AdminKey, adminCount, adminText, requestLanguage } from '@/i18n/admin'
import { FEATURED_ON_HOME } from '@/lib/catalog/featured'
import { siteUrl } from '@/lib/env'

import {
  ArrowIcon,
  GemIcon,
  GlobeIcon,
  HeartIcon,
  LayersIcon,
  PhotoIcon,
  PinIcon,
  PlusIcon,
  SettingsIcon,
  StarIcon,
  TagIcon,
} from './icons'
import { MostAsked } from './MostAsked'
import { NeedsAttention } from './NeedsAttention'

/**
 * The admin home (replaces Payload's dashboard): what the owner does most, as large
 * touch targets, with live counts so the state of the shop is visible at a glance.
 * Server component: counts come straight from the database on each visit.
 */
export async function Home(props: AdminViewServerProps) {
  const { req } = props.initPageResult
  const { payload, user } = req
  const admin = payload.config.routes.admin
  const lang = requestLanguage(req)
  const t = (key: AdminKey, vars?: Record<string, number | string>) => adminText(lang, key, vars)

  const count = (
    collection: 'categories' | 'cities' | 'customers' | 'media' | 'products' | 'sections',
    where?: Where,
  ) =>
    payload
      .count({ collection, where, overrideAccess: true })
      .then((r) => r.totalDocs)
      .catch(() => null)

  const [
    published,
    drafts,
    unavailable,
    photos,
    categories,
    cities,
    featured,
    customers,
    customersShown,
    sections,
  ] = await Promise.all([
    count('products', { _status: { equals: 'published' } }),
    // Waiting to be published: new drafts and unpublished changes to live pieces alike (the
    // latest save of each product is a draft; P3-9).
    payload
      .countVersions({
        collection: 'products',
        where: {
          and: [{ latest: { equals: true } }, { 'version._status': { equals: 'draft' } }],
        },
        overrideAccess: true,
      })
      .then((r) => r.totalDocs)
      .catch(() => null),
    count('products', {
      and: [{ _status: { equals: 'published' } }, { isAvailable: { equals: false } }],
    }),
    count('media'),
    count('categories', { isActive: { equals: true } }),
    count('cities', { isActive: { equals: true } }),
    count('products', {
      and: [{ _status: { equals: 'published' } }, { featured: { equals: true } }],
    }),
    count('customers', { isActive: { equals: true } }),
    payload
      .findGlobal({ slug: 'shop-settings', depth: 0, overrideAccess: true })
      .then((settings) => settings.showCustomers !== false)
      .catch(() => true),
    count('sections', { isActive: { equals: true } }),
  ])

  const n = (value: number | null) => (value === null ? '–' : value.toLocaleString('en-US'))
  /** Bold words in the tips are written <b>…</b> in every language. */
  const rich = (text: string) =>
    text
      .split(/(<b>.*?<\/b>)/)
      .map((part, i) =>
        part.startsWith('<b>') ? <strong key={i}>{part.slice(3, -4)}</strong> : part,
      )

  const name = user?.email?.split('@')[0] ?? ''

  return (
    <div className="sl-home gutter gutter--left gutter--right">
      <header className="sl-home__hero">
        <div className="sl-home__hero-text">
          <p className="sl-home__eyebrow">
            <StarIcon className="sl-home__eyebrow-icon" /> Starlight Jewellery
          </p>
          <h1 className="sl-home__title">
            {name ? t('home.helloName', { name }) : t('home.hello')}
          </h1>
          <p className="sl-home__lead">
            {published === null
              ? t('home.glance')
              : `${adminCount(lang, 'home.onSite', published, { count: n(published) })}${
                  drafts ? adminCount(lang, 'home.waiting', drafts, { count: n(drafts) }) : ''
                }.`}
          </p>
        </div>
        <Link className="sl-home__cta" href={`${admin}/collections/products/create`}>
          <PlusIcon className="sl-home__cta-icon" />
          {t('home.addProduct')}
        </Link>
      </header>

      <div className="sl-home__grid">
        <Link className="sl-tile sl-tile--products" href={`${admin}/collections/products`}>
          <GemIcon className="sl-tile__icon" />
          <span className="sl-tile__label">{t('products.plural')}</span>
          <span className="sl-tile__count">{n(published)}</span>
          <span className="sl-tile__note">
            {published === null
              ? t('home.openList')
              : [
                  t('home.published', { count: n(published) }),
                  drafts ? adminCount(lang, 'home.drafts', drafts, { count: n(drafts) }) : null,
                  unavailable ? t('home.unavailable', { count: n(unavailable) }) : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
          </span>
          <ArrowIcon className="sl-tile__arrow" />
        </Link>
        <Link className="sl-tile" href={`${admin}/collections/media`}>
          <PhotoIcon className="sl-tile__icon" />
          <span className="sl-tile__label">{t('media.plural')}</span>
          <span className="sl-tile__count">{n(photos)}</span>
          <span className="sl-tile__note">{t('home.photosNote')}</span>
          <ArrowIcon className="sl-tile__arrow" />
        </Link>
        <Link className="sl-tile" href={`${admin}/collections/categories`}>
          <TagIcon className="sl-tile__icon" />
          <span className="sl-tile__label">{t('categories.plural')}</span>
          <span className="sl-tile__count">{n(categories)}</span>
          <span className="sl-tile__note">{t('home.categoriesNote')}</span>
          <ArrowIcon className="sl-tile__arrow" />
        </Link>
        <Link className="sl-tile" href={`${admin}/collections/sections`}>
          <LayersIcon className="sl-tile__icon" />
          <span className="sl-tile__label">{t('sections.plural')}</span>
          <span className="sl-tile__count">{n(sections)}</span>
          <span className="sl-tile__note">{t('home.sectionsNote')}</span>
          <ArrowIcon className="sl-tile__arrow" />
        </Link>
        <Link className="sl-tile" href={`${admin}/collections/cities`}>
          <PinIcon className="sl-tile__icon" />
          <span className="sl-tile__label">{t('cities.plural')}</span>
          <span className="sl-tile__count">{n(cities)}</span>
          <span className="sl-tile__note">{t('home.citiesNote')}</span>
          <ArrowIcon className="sl-tile__arrow" />
        </Link>
        <Link className="sl-tile" href={`${admin}/collections/customers`}>
          <HeartIcon className="sl-tile__icon" />
          <span className="sl-tile__label">{t('customers.plural')}</span>
          <span className="sl-tile__count">{n(customers)}</span>
          <span className="sl-tile__note">
            {t(customersShown ? 'home.customersNote' : 'home.customersHidden')}
          </span>
          <ArrowIcon className="sl-tile__arrow" />
        </Link>
        <Link className="sl-tile" href={`${admin}/globals/shop-settings`}>
          <SettingsIcon className="sl-tile__icon" />
          <span className="sl-tile__label">{t('settings.label')}</span>
          <span className="sl-tile__note sl-tile__note--solo">{t('home.settingsNote')}</span>
          <ArrowIcon className="sl-tile__arrow" />
        </Link>
        <a className="sl-tile sl-tile--site" href={siteUrl()} target="_blank" rel="noreferrer">
          <GlobeIcon className="sl-tile__icon" />
          <span className="sl-tile__label">{t('home.viewSite')}</span>
          <span className="sl-tile__note sl-tile__note--solo">{t('home.viewSiteNote')}</span>
          <ArrowIcon className="sl-tile__arrow" />
        </a>
      </div>

      {featured !== null && featured > FEATURED_ON_HOME ? (
        <p className="sl-home__warning" role="note">
          {t('featured.homeWarning', { count: n(featured), places: FEATURED_ON_HOME })}{' '}
          <Link href={`${admin}/collections/products?where[featured][equals]=true`}>
            {t('featured.seeThem')}
          </Link>
        </p>
      ) : null}

      <NeedsAttention payload={payload} lang={lang} admin={admin} />

      <MostAsked payload={payload} lang={lang} admin={admin} />

      <section className="sl-home__tips" aria-label={t('home.tipsAria')}>
        <h2 className="sl-home__tips-title">{t('home.tipsTitle')}</h2>
        <ul className="sl-home__tips-list">
          <li>{rich(t('home.tip1'))}</li>
          <li>{rich(t('home.tip2'))}</li>
          <li>{rich(t('home.tip3'))}</li>
        </ul>
      </section>
    </div>
  )
}

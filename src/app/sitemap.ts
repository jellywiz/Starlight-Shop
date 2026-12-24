import type { MetadataRoute } from 'next'

import { DEFAULT_LOCALE, LOCALES, LOCALE_META } from '@/i18n/config'
import {
  getCatalogFilters,
  getShopSettings,
  listPublishedProductSlugs,
  listSections,
} from '@/lib/catalog/queries'
import { siteUrl } from '@/lib/env'

export const dynamic = 'force-dynamic'

/** Published canonical pages only; filtered catalog URLs and admin are excluded. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl()
  let defaultLocale = DEFAULT_LOCALE
  try {
    defaultLocale = (await getShopSettings(DEFAULT_LOCALE)).settings.defaultLocale
  } catch {
    defaultLocale = DEFAULT_LOCALE
  }
  const languagesFor = (path: string) => {
    const languages: Record<string, string> = {}
    for (const code of LOCALES) {
      languages[LOCALE_META[code].htmlLang] = `${base}/${code}${path}`
    }
    languages['x-default'] = `${base}/${defaultLocale}${path}`
    return languages
  }
  const staticPaths = ['', '/products', '/about', '/contact']
  const entries: MetadataRoute.Sitemap = []
  for (const path of staticPaths) {
    for (const code of LOCALES) {
      entries.push({
        url: `${base}/${code}${path}`,
        changeFrequency: path === '/products' ? 'daily' : 'weekly',
        priority: path === '' ? 1 : 0.8,
        alternates: { languages: languagesFor(path) },
      })
    }
  }
  let products: { slug: string; updatedAt: string }[] = []
  try {
    products = await listPublishedProductSlugs()
  } catch {
    products = []
  }
  // Category landing pages: listed categories only (active, with published products).
  let categories: string[] = []
  try {
    categories = (await getCatalogFilters(DEFAULT_LOCALE)).categories.map((c) => c.slug)
  } catch {
    categories = []
  }
  for (const slug of categories) {
    const path = `/products?category=${encodeURIComponent(slug)}`
    for (const code of LOCALES) {
      entries.push({
        url: `${base}/${code}${path}`,
        changeFrequency: 'daily',
        priority: 0.8,
        alternates: { languages: languagesFor(path) },
      })
    }
  }
  // The owner's sections, while they have pieces to show.
  let sections: string[] = []
  try {
    sections = (await listSections(DEFAULT_LOCALE))
      .filter((s) => s.items.length > 0)
      .map((s) => s.address)
  } catch {
    sections = []
  }
  for (const address of sections) {
    const path = `/collections/${address}`
    for (const code of LOCALES) {
      entries.push({
        url: `${base}/${code}${path}`,
        changeFrequency: 'daily',
        priority: 0.8,
        alternates: { languages: languagesFor(path) },
      })
    }
  }
  for (const product of products) {
    const path = `/products/${product.slug}`
    for (const code of LOCALES) {
      entries.push({
        url: `${base}/${code}${path}`,
        lastModified: product.updatedAt,
        changeFrequency: 'weekly',
        priority: 0.7,
        alternates: { languages: languagesFor(path) },
      })
    }
  }
  return entries
}

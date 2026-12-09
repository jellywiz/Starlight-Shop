import type { Locale } from '@/i18n/config'

/**
 * "Back to the catalogue" (shop experience item 3): the last catalogue page a visitor looked
 * at in this tab (its filters, sort and page) and how far down they were, so the "Products"
 * link on a piece returns there instead of to the full list at the top. Kept in
 * sessionStorage (this tab only, gone when it closes); nothing is sent anywhere.
 */
export type CatalogueSpot = { url: string; y: number }

const KEY = (locale: Locale) => `sl-catalogue:${locale}`
/** Set when the next catalogue page should scroll back to where the visitor was. */
export const RESTORE_KEY = 'sl-catalogue-restore'

/** Only this language's catalogue list itself (`/en/products?…`), never a product page. */
export function isCatalogueUrl(url: string, locale: Locale): boolean {
  if (!url.startsWith('/') || url.startsWith('//')) {
    return false
  }
  const path = url.split(/[?#]/, 1)[0]
  return path === `/${locale}/products`
}

export function parseCatalogueSpot(raw: string | null, locale: Locale): CatalogueSpot | null {
  if (!raw) {
    return null
  }
  try {
    const value = JSON.parse(raw) as Partial<CatalogueSpot>
    if (typeof value?.url !== 'string' || !isCatalogueUrl(value.url, locale)) {
      return null
    }
    const y = typeof value.y === 'number' && Number.isFinite(value.y) ? Math.max(0, value.y) : 0
    return { url: value.url, y: Math.round(y) }
  } catch {
    return null
  }
}

export function readCatalogueSpot(locale: Locale): CatalogueSpot | null {
  try {
    return parseCatalogueSpot(sessionStorage.getItem(KEY(locale)), locale)
  } catch {
    return null
  }
}

export function saveCatalogueSpot(locale: Locale, spot: CatalogueSpot): void {
  if (!isCatalogueUrl(spot.url, locale)) {
    return
  }
  try {
    sessionStorage.setItem(KEY(locale), JSON.stringify({ url: spot.url, y: Math.round(spot.y) }))
  } catch {
    // Storage blocked (private mode): the link falls back to the full catalogue.
  }
}

/** Asks the catalogue page at `url` to scroll back to the saved spot when it shows. */
export function requestRestore(url: string): void {
  try {
    sessionStorage.setItem(RESTORE_KEY, url)
  } catch {
    // Not restored; the page opens at the top.
  }
}

/** The URL a restore was asked for, once (it is cleared as it is read). */
export function takeRestore(): string | null {
  try {
    const url = sessionStorage.getItem(RESTORE_KEY)
    sessionStorage.removeItem(RESTORE_KEY)
    return url
  } catch {
    return null
  }
}

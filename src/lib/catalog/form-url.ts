import type { Locale } from '@/i18n/config'

/** What the catalogue filter form shows; every field is a string exactly as the visitor sees it. */
export type FieldValues = {
  q: string
  category: string
  min: string
  max: string
  availability: string
  /** '1' when only pieces on sale are wanted, else empty. */
  sale: string
  sort: string
}

const FIELD_NAMES = ['q', 'category', 'min', 'max', 'availability', 'sale', 'sort'] as const

/**
 * Builds the canonical catalogue URL from the filter form, dropping empty values, defaults
 * and the page. "relevance" is only meaningful while searching: it is the default then, and
 * without a search the server would read it as "newest" anyway, so it never reaches the URL
 * (P2-10). Any other chosen sort is kept whether or not there is a search.
 */
export function catalogUrl(values: FieldValues, locale: Locale): string {
  const params = new URLSearchParams()
  const q = values.q.trim()
  for (const key of FIELD_NAMES) {
    const trimmed = values[key].trim()
    if (!trimmed) {
      continue
    }
    if (key === 'availability' && trimmed === 'all') {
      continue
    }
    if (key === 'sort' && (trimmed === 'relevance' || (!q && trimmed === 'newest'))) {
      continue
    }
    params.append(key, trimmed)
  }
  const qs = params.toString()
  return `/${locale}/products${qs ? `?${qs}` : ''}`
}

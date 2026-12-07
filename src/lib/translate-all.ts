import { type Locale, LOCALES } from '@/i18n/config'

/** The product's trilingual text fields, in form order (src/collections/Products.ts). */
export const PRODUCT_TEXT_FIELDS = ['name', 'description', 'material', 'colour', 'size'] as const
export type ProductTextField = (typeof PRODUCT_TEXT_FIELDS)[number]

export type TextValues = Record<ProductTextField, Record<Locale, string>>

export type TranslationStep = { field: ProductTextField; from: Locale; to: Locale[] }

/** When languages are equally complete: English first (machines translate it best). */
const TIE_ORDER: Locale[] = ['en', 'ckb', 'ar']

/**
 * "Translate the whole product" (src/components/admin/TranslateAll.tsx): one step per
 * field that has some languages written and some empty; only empty ones are filled. Each
 * field is translated from the language she has written most of the product in, so the
 * name and description come from the same language when they can.
 */
export function planTranslations(values: TextValues): TranslationStep[] {
  const written = (field: ProductTextField, locale: Locale) => values[field][locale].trim() !== ''
  const completeness = (locale: Locale) =>
    PRODUCT_TEXT_FIELDS.filter((field) => written(field, locale)).length
  const preference = [...LOCALES].sort(
    (a, b) => completeness(b) - completeness(a) || TIE_ORDER.indexOf(a) - TIE_ORDER.indexOf(b),
  )
  const steps: TranslationStep[] = []
  for (const field of PRODUCT_TEXT_FIELDS) {
    const from = preference.find((locale) => written(field, locale))
    const to = LOCALES.filter((locale) => !written(field, locale))
    if (from && to.length > 0) {
      steps.push({ field, from, to })
    }
  }
  return steps
}

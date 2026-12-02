import { type AdminLanguage, adminText } from '@/i18n/admin'
import { LOCALES, type Locale } from '@/i18n/config'
import { isValidIqd } from '@/lib/catalog/dinar'

/**
 * What a product needs before it can be published (spec section 5 "Publishing
 * validation"), in a form the browser can evaluate on the live form so the owner sees
 * what is missing before pressing Publish. The server (src/hooks/products.ts) applies the
 * same rules and, in addition, checks that the category is active and every photo still
 * exists — things only the database knows.
 */

/** Field limits from the product data contract (spec section 5). */
export const LIMITS = {
  name: 160,
  description: 5000,
  photosMin: 1,
  photosMax: 8,
  /** Optional details (U8): material, colour, length or size. */
  detail: 80,
} as const

export type PublicationValues = {
  name?: Partial<Record<Locale, unknown>> | null
  description?: Partial<Record<Locale, unknown>> | null
  category?: unknown
  photos?: unknown
  priceIqd?: unknown
  isAvailable?: unknown
}

export type PublicationCheck = {
  key: 'name' | 'description' | 'category' | 'photos' | 'price' | 'availability'
  label: string
  /** What is still missing, in the owner's words (admin language); empty when complete. */
  missing: string
  ok: boolean
}

function filled(value: unknown, maxLength: number): boolean {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= maxLength
}

function missingLanguages(map: PublicationValues['name'], maxLength: number): Locale[] {
  return LOCALES.filter((locale) => !filled(map?.[locale], maxLength))
}

function isChosen(value: unknown): boolean {
  if (value === null || value === undefined || value === '') {
    return false
  }
  if (typeof value === 'object') {
    const id =
      (value as { id?: unknown; value?: unknown }).id ?? (value as { value?: unknown }).value
    return id !== null && id !== undefined && id !== ''
  }
  return true
}

function countPhotos(value: unknown): number {
  return Array.isArray(value) ? value.filter(isChosen).length : 0
}

/** The checklist for the given (live) values, in the order the form shows the fields. */
export function publicationChecklist(
  values: PublicationValues,
  lang: AdminLanguage = 'en',
): PublicationCheck[] {
  const t = (key: Parameters<typeof adminText>[1], vars?: Record<string, number | string>) =>
    adminText(lang, key, vars)
  const languageList = (locales: Locale[]) =>
    locales.map((l) => t(`languageShort.${l}`)).join(t('common.listSeparator'))
  const missingNames = missingLanguages(values.name, LIMITS.name)
  const missingDescriptions = missingLanguages(values.description, LIMITS.description)
  const photos = countPhotos(values.photos)
  const priceOk = isValidIqd(
    typeof values.priceIqd === 'string' && values.priceIqd.trim() !== ''
      ? Number(values.priceIqd)
      : values.priceIqd,
  )
  return [
    {
      key: 'name',
      label: t('checklist.name'),
      missing: missingNames.length
        ? t('checklist.missingIn', { languages: languageList(missingNames) })
        : '',
      ok: missingNames.length === 0,
    },
    {
      key: 'description',
      label: t('checklist.description'),
      missing: missingDescriptions.length
        ? t('checklist.missingIn', { languages: languageList(missingDescriptions) })
        : '',
      ok: missingDescriptions.length === 0,
    },
    {
      key: 'category',
      label: t('checklist.category'),
      missing: isChosen(values.category) ? '' : t('checklist.chooseOne'),
      ok: isChosen(values.category),
    },
    {
      key: 'photos',
      label: t('checklist.photos', { min: LIMITS.photosMin, max: LIMITS.photosMax }),
      missing:
        photos < LIMITS.photosMin
          ? t('checklist.addPhoto')
          : photos > LIMITS.photosMax
            ? t('checklist.removePhotos', { count: photos - LIMITS.photosMax })
            : '',
      ok: photos >= LIMITS.photosMin && photos <= LIMITS.photosMax,
    },
    {
      key: 'price',
      label: t('checklist.price'),
      missing: priceOk ? '' : t('checklist.enterPrice'),
      ok: priceOk,
    },
    {
      key: 'availability',
      label: t('checklist.availability'),
      missing: typeof values.isAvailable === 'boolean' ? '' : t('checklist.tickAvailable'),
      ok: typeof values.isAvailable === 'boolean',
    },
  ]
}

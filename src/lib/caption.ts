import { type Locale, LOCALES } from '@/i18n/config'
import { formatIqd } from '@/lib/catalog/dinar'

/**
 * The Instagram post text for a product (the admin's "Post text for Instagram",
 * src/components/admin/InstagramCaption.tsx): one block per chosen language, each with
 * its price, then the product link. Pure, so the admin and the tests share it; the AI
 * only ever writes the words (src/lib/caption-ai.ts), the price and link are added here
 * so they are always exact.
 */

/** The site's own price formats (src/i18n/dictionaries/*.ts `currencyFormat`). */
export const CAPTION_CURRENCY: Record<Locale, string> = {
  ckb: '{amount} دینار',
  ar: '{amount} د.ع',
  en: 'IQD {amount}',
}

/** Longest AI-written block per language. */
export const MAX_CAPTION_BODY = 700

/** The plain wording: the name, then the description. */
export function templateBody(name: string | undefined, description: string | undefined): string {
  return [name?.trim(), description?.trim()].filter(Boolean).join('\n')
}

export function buildCaption(args: {
  languages: readonly Locale[]
  bodies: Partial<Record<Locale, string>>
  priceIqd?: number | null
  link?: string | null
}): string {
  const price = typeof args.priceIqd === 'number' && args.priceIqd > 0 ? args.priceIqd : null
  const blocks = LOCALES.filter((locale) => args.languages.includes(locale))
    .map((locale) => {
      const body = args.bodies[locale]?.trim()
      if (!body) {
        return ''
      }
      return price === null ? body : `${body}\n${formatIqd(price, CAPTION_CURRENCY[locale])}`
    })
    .filter(Boolean)
  if (args.link) {
    blocks.push(args.link)
  }
  return blocks.join('\n\n')
}

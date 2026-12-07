import { LOCALES, type Locale } from '@/i18n/config'
import { LIMITS } from '@/lib/catalog/publication'
import { aiJson, stringAt, type AiOptions, type AiPart, type AiResult } from '@/lib/ai'
import { LANGUAGE_NAME, SORANI_GUIDE } from '@/lib/translate'

/**
 * "Suggest from the photos" in the product form (docs/decisions.md): Gemini or Claude looks at the
 * product's first photos and drafts a name and a short description in every language.
 * The owner reads, edits and saves; nothing is saved here.
 */

/** The cover and the next photo are enough to see the piece; more only costs time. */
export const SUGGEST_PHOTOS = 2

export type Translated = Record<Locale, string>
export type ProductSuggestion = { name: Translated; description: Translated }

export type SuggestHints = {
  /** The chosen category's English name, e.g. "Necklaces". */
  category?: string | null
  /** Whatever the owner already wrote, in any language (name, notes). */
  written?: string | null
}

export function suggestionPrompt(hints: SuggestHints): string {
  return [
    'You write product listings for Starlight Jewellery, a jewellery shop in the Kurdistan',
    'Region of Iraq. Customers browse on their phones and order through Instagram.',
    'Look at the photos of one piece and write, in each language:',
    '- "name": a short product name, 2 to 5 words, like a shop would label it',
    '  (e.g. "Silver-tone star necklace"). No brand names, no prices.',
    '- "description": 2 or 3 short, warm sentences: what the piece is, its shape, colour',
    '  and style, and when or how to wear it or who it suits as a gift.',
    'Describe only what is visible. Never claim the metal or its purity (gold, 21K, 925',
    'silver), real gemstones, weight, size or price: say "gold-tone", "silver-tone",',
    '"stones" or "crystals" instead, unless the owner\'s notes below say otherwise.',
    'Write each language natively, not as a word-for-word translation: "ckb" =',
    `${LANGUAGE_NAME.ckb}; "ar" = ${LANGUAGE_NAME.ar}; "en" = ${LANGUAGE_NAME.en}.`,
    'The name means the same piece in all three languages.',
    SORANI_GUIDE,
    hints.category ? `The piece is in the shop's category: ${hints.category}.` : '',
    hints.written
      ? `The owner's own notes or name (use them; they win over what you see): ${hints.written}`
      : '',
  ]
    .filter(Boolean)
    .join('\n')
}

const translatedSchema = (what: string) => ({
  type: 'object',
  properties: Object.fromEntries(
    LOCALES.map((locale) => [
      locale,
      { type: 'string', description: `${what} in ${LANGUAGE_NAME[locale]}` },
    ]),
  ),
  required: [...LOCALES],
})

function translatedAt(answer: unknown, key: string, max: number): Translated | null {
  const group =
    answer && typeof answer === 'object' ? (answer as Record<string, unknown>)[key] : null
  const result: Partial<Translated> = {}
  for (const locale of LOCALES) {
    const value = stringAt(group, locale, max)
    if (!value) {
      return null
    }
    result[locale] = value
  }
  return result as Translated
}

export async function suggestFromPhotos(args: {
  photos: { mimeType: string; data: string }[]
  hints?: SuggestHints
  options?: AiOptions
}): Promise<AiResult<ProductSuggestion>> {
  const parts: AiPart[] = [
    ...args.photos.slice(0, SUGGEST_PHOTOS).map((photo) => ({ image: photo })),
    { text: 'Write the name and description for this piece.' },
  ]
  return aiJson(
    {
      instructions: suggestionPrompt(args.hints ?? {}),
      parts,
      schema: {
        type: 'object',
        properties: {
          name: translatedSchema('The product name'),
          description: translatedSchema('The product description'),
        },
        required: ['name', 'description'],
      },
      temperature: 0.4,
      // Reading photos and writing six texts can take a while on the free tier.
      timeoutMs: 40_000,
      maxTokens: 4096,
      accept: (answer) => {
        const name = translatedAt(answer, 'name', LIMITS.name)
        const description = translatedAt(answer, 'description', LIMITS.description)
        return name && description ? { name, description } : null
      },
    },
    args.options,
  )
}

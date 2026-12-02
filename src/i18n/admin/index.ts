import { ar } from './ar'
import { ckb } from './ckb'
import { type AdminDictionary, type AdminKey, en } from './en'

/**
 * The admin speaks English, Arabic and Sorani Kurdish (owner decision, docs/decisions.md).
 * The owner picks the language in the menu or on her account page; Payload remembers it
 * in the `payload-lng` cookie.
 *
 *  - `adminLabel(key)` gives the three versions as one object, the form Payload accepts
 *    for labels, descriptions and group names in collection configs.
 *  - `adminText(lang, key, vars)` / `adminCount(...)` give one string, for server messages
 *    (hooks) and for the custom admin components.
 */
export const ADMIN_LANGUAGES = ['en', 'ar', 'ckb'] as const
export type AdminLanguage = (typeof ADMIN_LANGUAGES)[number]

/** Languages the admin writes right to left. Payload only knows Arabic, Persian and Hebrew. */
export const ADMIN_RTL: readonly AdminLanguage[] = ['ar', 'ckb']

const DICTIONARIES: Record<AdminLanguage, AdminDictionary> = { en, ar, ckb }

export type { AdminKey }

export function adminLanguage(value: unknown): AdminLanguage {
  return typeof value === 'string' && (ADMIN_LANGUAGES as readonly string[]).includes(value)
    ? (value as AdminLanguage)
    : 'en'
}

/** The admin language of a request (its `payload-lng` cookie or browser language). */
export function requestLanguage(
  req: { i18n?: { language?: string } | null } | undefined | null,
): AdminLanguage {
  return adminLanguage(req?.i18n?.language)
}

type Vars = Record<string, number | string>

function fill(template: string, vars?: Vars): string {
  if (!vars) {
    return template
  }
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in vars ? String(vars[name]) : match,
  )
}

export function adminText(lang: AdminLanguage, key: AdminKey, vars?: Vars): string {
  return fill(DICTIONARIES[lang][key] ?? en[key], vars)
}

export type CountedKey = {
  [K in AdminKey]: K extends `${infer Base}_one`
    ? `${Base}_other` extends AdminKey
      ? Base
      : never
    : never
}[AdminKey]

/** A sentence with a count: the `_one` form for exactly 1, `_other` otherwise. */
export function adminCount(
  lang: AdminLanguage,
  key: CountedKey,
  count: number,
  vars?: Vars,
): string {
  const form = (count === 1 ? `${key}_one` : `${key}_other`) as AdminKey
  return adminText(lang, form, { count, ...vars })
}

/** The three versions of a static text, as Payload expects for labels and descriptions. */
export function adminLabel(key: AdminKey): Record<AdminLanguage, string> {
  return { en: en[key], ar: ar[key], ckb: ckb[key] }
}

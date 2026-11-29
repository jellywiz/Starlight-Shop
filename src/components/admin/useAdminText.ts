'use client'

import { useTranslation } from '@payloadcms/ui'
import { useCallback } from 'react'

import {
  type AdminKey,
  type AdminLanguage,
  adminCount,
  adminLanguage,
  adminText,
} from '@/i18n/admin'

/** The admin's own texts in the language the owner chose (client components). */
export function useAdminText() {
  const { i18n } = useTranslation()
  const lang: AdminLanguage = adminLanguage(i18n.language)
  const t = useCallback(
    (key: AdminKey, vars?: Record<string, number | string>) => adminText(lang, key, vars),
    [lang],
  )
  const tc = useCallback(
    (
      key: Parameters<typeof adminCount>[1],
      count: number,
      vars?: Record<string, number | string>,
    ) => adminCount(lang, key, count, vars),
    [lang],
  )
  return { lang, t, tc }
}

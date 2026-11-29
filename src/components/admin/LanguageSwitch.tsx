'use client'

import { useTranslation } from '@payloadcms/ui'
import React from 'react'

import { type AdminLanguage, ADMIN_LANGUAGES } from '@/i18n/admin'

import { useAdminText } from './useAdminText'

/** Each language written in itself, so it can be found whatever the current language is. */
const NATIVE: Record<AdminLanguage, string> = {
  en: 'English',
  ar: 'العربية',
  ckb: 'کوردی',
}

/**
 * Admin language switch in the menu (English / العربية / کوردی). Payload stores the
 * choice in the `payload-lng` cookie and reloads the screen in that language; the same
 * choice is also on the account page.
 */
export function LanguageSwitch() {
  const { t, lang } = useAdminText()
  const { switchLanguage } = useTranslation()

  return (
    <div className="sl-appearance sl-language" role="group" aria-label={t('nav.language')}>
      <span className="sl-appearance__label">{t('nav.language')}</span>
      <div className="sl-appearance__options">
        {ADMIN_LANGUAGES.map((code) => (
          <button
            key={code}
            type="button"
            className="sl-appearance__option"
            lang={code}
            aria-pressed={lang === code}
            onClick={() => {
              if (code !== lang) {
                void switchLanguage?.(code as Parameters<NonNullable<typeof switchLanguage>>[0])
              }
            }}
          >
            {NATIVE[code]}
          </button>
        ))}
      </div>
    </div>
  )
}

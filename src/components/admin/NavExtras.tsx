import type { ServerProps } from 'payload'
import React from 'react'

import { adminText, requestLanguage } from '@/i18n/admin'
import { siteUrl } from '@/lib/env'

import { AppearanceSwitch } from './AppearanceSwitch'
import { GlobeIcon } from './icons'
import { LanguageSwitch } from './LanguageSwitch'
import { NavOpener } from './NavOpener'

/**
 * Rendered after the collection links in the admin navigation: a link to the public site,
 * the admin language and the light/dark/auto appearance switch.
 */
export function NavExtras({ i18n }: Pick<ServerProps, 'i18n'>) {
  const lang = requestLanguage({ i18n })
  return (
    <div className="sl-nav-extras">
      <NavOpener />
      <a className="sl-nav-extras__link" href={siteUrl()} target="_blank" rel="noreferrer">
        <GlobeIcon className="sl-nav-extras__icon" />
        <span>{adminText(lang, 'nav.viewSite')}</span>
      </a>
      <LanguageSwitch />
      <AppearanceSwitch />
    </div>
  )
}

import Link from 'next/link'
import { Suspense } from 'react'

import { LOCALES, LOCALE_META, type Locale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionary'
import { deliveryFeesPath } from '@/lib/catalog/links'
import type { PublicShopSettings } from '@/lib/shop'

import { DesktopNav } from './DesktopNav'
import { HeaderFavouritesLink } from './HeaderFavouritesLink'
import { LanguageMenu } from './LanguageMenu'
import { LanguageSwitcher } from './LanguageSwitcher'
import { MobileMenu } from './MobileMenu'
import { SiteSearch } from './SiteSearch'
import { ThemeToggle } from './ThemeToggle'

/**
 * Sticky header (spec section 2): logo, Home, Products, Delivery fees, About, Contact,
 * Saved (the pieces saved in this browser, U14), search, the light/dark switch and the
 * language switcher. The logo keeps its own light background and is never mirrored in
 * RTL. No shopping or account icons exist.
 */
export function SiteHeader({
  locale,
  dict,
  settings,
}: {
  locale: Locale
  dict: Dictionary
  settings: PublicShopSettings
}) {
  const items = [
    { href: `/${locale}`, label: dict.nav.home },
    { href: `/${locale}/products`, label: dict.nav.products },
    { href: deliveryFeesPath(locale), label: dict.nav.delivery },
    { href: `/${locale}/about`, label: dict.nav.about },
    { href: `/${locale}/contact`, label: dict.nav.contact },
    { href: `/${locale}/favourites`, label: dict.nav.favourites, isFavourites: true },
  ]
  return (
    <header className="site-header sticky top-0 z-30 border-b border-line bg-surface/85 text-ink backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-2.5 sm:gap-3 sm:px-6">
        <Link
          href={`/${locale}`}
          className="flex shrink-0 items-center gap-2 sm:gap-2.5"
          aria-label={dict.nav.logoLinkLabel}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/logo-mark-128.webp"
            alt=""
            width={44}
            height={44}
            className="h-11 w-11 rounded-xl"
          />
          <span className="text-base font-semibold text-heading max-[360px]:sr-only sm:text-lg">
            {settings.publicName}
          </span>
        </Link>
        <DesktopNav items={items} navLabel={dict.nav.mainNavigation} />
        <SiteSearch
          locale={locale}
          labels={{
            search: dict.catalog.searchLabel,
            // Short: the header field is narrow, and the full wording was cut off (U15).
            placeholder: dict.catalog.searchShort,
            button: dict.catalog.searchButton,
            suggestions: dict.search.suggestions,
            searchFor: dict.search.searchFor,
            noMatches: dict.search.noMatches,
            close: dict.search.close,
            loading: dict.search.loading,
            failed: dict.search.failed,
            count: dict.search.count,
            currencyFormat: dict.common.currencyFormat,
          }}
        />
        <div className="flex items-center gap-0.5 sm:ms-2 sm:gap-1">
          <div className="hidden lg:block">
            <Suspense
              fallback={
                <nav aria-label={dict.nav.language} className="flex items-center gap-1">
                  {LOCALES.map((code) => {
                    const active = code === locale
                    return (
                      <Link
                        key={code}
                        href={`/${code}`}
                        lang={LOCALE_META[code].htmlLang}
                        dir={LOCALE_META[code].dir}
                        hrefLang={LOCALE_META[code].htmlLang}
                        aria-current={active ? 'true' : undefined}
                        className={`rounded-full px-3 py-1 text-sm ${active ? 'bg-primary font-semibold text-on-primary' : 'text-ink-soft hover:bg-surface-2 hover:text-heading'}`}
                      >
                        {LOCALE_META[code].label}
                      </Link>
                    )
                  })}
                </nav>
              }
            >
              <LanguageSwitcher current={locale} label={dict.nav.language} />
            </Suspense>
          </div>
          {/* Phones and tablets: saved count shortcut (when > 0) and language globe. */}
          <HeaderFavouritesLink locale={locale} label={dict.nav.favourites} />
          <Suspense
            fallback={
              <span aria-hidden="true" className="block h-9 w-9 sm:h-10 sm:w-10 lg:hidden" />
            }
          >
            <LanguageMenu current={locale} label={dict.nav.language} />
          </Suspense>
          <ThemeToggle
            labels={{
              toDark: dict.nav.switchToDark,
              toLight: dict.nav.switchToLight,
              toAuto: dict.nav.switchToAuto,
            }}
          />
          <MobileMenu
            items={items}
            openLabel={dict.nav.openMenu}
            closeLabel={dict.nav.closeMenu}
            navLabel={dict.nav.mainNavigation}
          />
        </div>
      </div>
    </header>
  )
}

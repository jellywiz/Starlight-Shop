import { type NextRequest, NextResponse } from 'next/server'

import { DEFAULT_LOCALE, isLocale } from '@/i18n/config'

/**
 * Site sections that exist in every language. An address that starts with one of them
 * but has no language (`/about`, `/products/ring?x=1`, an old or hand-typed link) is
 * sent permanently to the same address in the default language (P2-2).
 */
const SECTIONS = new Set(['about', 'contact', 'products', 'collections', 'favourites'])

/**
 * Other paths whose first segment is not a language (`/fr`, `/wp-admin`, `/fr/products`) are
 * answered by the default language's catch-all page, which renders the translated 404
 * with a real 404 status. Without this they would reach the home or catalogue page,
 * whose loading placeholders stream the page shell before the page can say "not found",
 * leaving the status at 200 (Next.js then only adds a noindex meta tag).
 */
export function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname
  const first = pathname.split('/')[1] ?? ''
  // "/" goes to the cached redirect to the default language (src/app/(root)/start).
  if (pathname === '/') {
    return NextResponse.rewrite(new URL('/start/home', request.url))
  }
  // The home page is cached and reads no URL parameters; a chosen delivery city (the
  // no-JavaScript form, a shared link) is served by the cached per-city page instead.
  // The visitor's address keeps its `?city=`.
  if (isLocale(first) && pathname === `/${first}`) {
    const city = request.nextUrl.searchParams.get('city')
    if (city && /^[1-9]\d{0,8}$/.test(city)) {
      return NextResponse.rewrite(new URL(`/${first}/city/${city}`, request.url))
    }
  }
  if (first === '' || isLocale(first) || first.includes('.')) {
    return NextResponse.next()
  }
  if (SECTIONS.has(first)) {
    const target = request.nextUrl.clone()
    target.pathname = `/${DEFAULT_LOCALE}${pathname}`
    return NextResponse.redirect(target, 308)
  }
  return NextResponse.rewrite(new URL(`/${DEFAULT_LOCALE}/~${pathname}`, request.url))
}

export const config = {
  // The admin, the API, Next's own assets, the cache-drop route and public files
  // (anything with a file extension) are never touched.
  matcher: ['/((?!admin|api|_next|site-cache|brand|.*\\..*).*)'],
}

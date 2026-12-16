'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useSyncExternalStore } from 'react'

import { readFavourites, serverFavourites, subscribeFavourites } from '@/lib/site/favourites'

import { LinkDot } from './LinkPending'

type Item = { href: string; label: string; isFavourites?: boolean }

/**
 * Desktop main navigation links with `aria-current="page"` on the active route and a live
 * count pill on Saved whenever at least one piece is saved.
 */
export function DesktopNav({ items, navLabel }: { items: Item[]; navLabel: string }) {
  const pathname = usePathname()
  const savedCount = useSyncExternalStore(
    subscribeFavourites,
    readFavourites,
    serverFavourites,
  ).length

  return (
    <nav aria-label={navLabel} className="ms-3 hidden lg:block">
      <ul className="flex items-center gap-0.5">
        {items.map((item) => {
          const active = !item.href.includes('#') && pathname === item.href
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-surface-2 text-heading'
                    : 'text-ink-soft hover:bg-surface-2 hover:text-heading'
                }`}
              >
                {item.label}
                {item.isFavourites && savedCount > 0 ? (
                  <span
                    aria-hidden="true"
                    className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-bold leading-none text-on-primary"
                  >
                    {savedCount > 99 ? '99+' : savedCount}
                  </span>
                ) : null}
                <LinkDot />
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

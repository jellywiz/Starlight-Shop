'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

import { LinkDot } from './LinkPending'

type Item = { href: string; label: string }

/**
 * Desktop main navigation links with `aria-current="page"` on the active route.
 */
export function DesktopNav({ items, navLabel }: { items: Item[]; navLabel: string }) {
  const pathname = usePathname()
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
                className={`rounded-full px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-surface-2 text-heading'
                    : 'text-ink-soft hover:bg-surface-2 hover:text-heading'
                }`}
              >
                {item.label}
                <LinkDot />
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

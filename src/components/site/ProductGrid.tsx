import type { Locale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionary'
import type { CatalogItem } from '@/lib/catalog/types'

import { ProductCard } from './ProductCard'

export function ProductGrid({
  items,
  locale,
  dict,
  eagerCount = 0,
  layout = 'full',
  headingLevel = 'h3',
}: {
  items: CatalogItem[]
  locale: Locale
  dict: Dictionary
  eagerCount?: number
  layout?: 'full' | 'catalog'
  headingLevel?: 'h2' | 'h3'
}) {
  // With only a few pieces (a new shop, a small category), the full-width grid gives them
  // bigger cards instead of a row with empty columns at the end (U15).
  const few = layout === 'full' && items.length <= 3 ? items.length : 0
  const sizes =
    layout === 'catalog'
      ? '(min-width: 1152px) 262px, (min-width: 1024px) calc((100vw - 368px) / 3), (min-width: 768px) calc((100vw - 352px) / 2), (min-width: 640px) calc((100vw - 64px) / 2), (min-width: 360px) calc((100vw - 48px) / 2), calc(100vw - 32px)'
      : few === 1 || few === 2
        ? '(min-width: 768px) 384px, (min-width: 360px) calc((100vw - 48px) / 2), calc(100vw - 32px)'
        : few === 3
          ? '(min-width: 1152px) 358px, (min-width: 768px) calc((100vw - 80px) / 3), (min-width: 360px) calc((100vw - 48px) / 2), calc(100vw - 32px)'
          : '(min-width: 1280px) 264px, (min-width: 1152px) 358px, (min-width: 768px) calc((100vw - 80px) / 3), (min-width: 640px) calc((100vw - 64px) / 2), (min-width: 360px) calc((100vw - 48px) / 2), calc(100vw - 32px)'
  const columns =
    layout === 'catalog'
      ? 'lg:grid-cols-3'
      : few === 1
        ? 'md:max-w-sm md:grid-cols-1'
        : few === 2
          ? 'md:max-w-3xl md:grid-cols-2'
          : few === 3
            ? 'md:grid-cols-3'
            : 'md:grid-cols-3 xl:grid-cols-4'
  return (
    <ul
      className={`product-grid grid grid-cols-1 gap-4 min-[360px]:grid-cols-2 ${columns}`}
      role="list"
      data-few={few || undefined}
    >
      {items.map((item, index) => (
        <li key={item.id}>
          <ProductCard
            item={item}
            locale={locale}
            dict={dict}
            priority={index < eagerCount}
            sizes={sizes}
            headingLevel={headingLevel}
          />
        </li>
      ))}
    </ul>
  )
}

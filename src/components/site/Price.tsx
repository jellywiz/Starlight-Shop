import type { Dictionary } from '@/i18n/dictionary'
import { formatIqd } from '@/lib/catalog/dinar'

/**
 * Whole-dinar amount inside the translated currency label, isolated left-to-right so the
 * digits read correctly in Sorani and Arabic text. Same ASCII digits in every language.
 * On sale, the old price follows, smaller and crossed out.
 */
export function Price({
  amount,
  oldAmount = null,
  dict,
  className = '',
}: {
  amount: number
  oldAmount?: number | null
  dict: Dictionary
  className?: string
}) {
  if (oldAmount !== null) {
    return (
      <span className={className} data-testid="sale-price">
        <bdi dir="ltr" className="ltr-isolate font-semibold whitespace-nowrap tabular-nums">
          {formatIqd(amount, dict.common.currencyFormat)}
        </bdi>{' '}
        <span className="text-[0.75em] font-normal whitespace-nowrap text-ink-muted">
          <span className="sr-only">{dict.common.oldPrice} </span>
          <s>
            {/* The line is set here: an inline-block does not take it from the <s>. */}
            <bdi dir="ltr" className="ltr-isolate tabular-nums line-through">
              {formatIqd(oldAmount, dict.common.currencyFormat)}
            </bdi>
          </s>
        </span>
      </span>
    )
  }
  return (
    <bdi dir="ltr" className={`ltr-isolate font-semibold tabular-nums ${className}`}>
      {formatIqd(amount, dict.common.currencyFormat)}
    </bdi>
  )
}

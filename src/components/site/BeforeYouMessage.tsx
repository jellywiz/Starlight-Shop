import {
  BEFORE_YOU_MESSAGE,
  showDraftAnswers,
  visibleQuestions,
} from '@/content/before-you-message'
import type { Locale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionary'

import { SparkleIcon } from './Sparkles'

/**
 * "Before you message us" (shop experience item 2): short answers about payment, delivery
 * time, exchanges and care, so a visitor is not left unsure before writing on Instagram.
 * Each question opens on its own (<details>, works without JavaScript). The text lives in
 * src/content/before-you-message.ts; unconfirmed placeholder answers never show live.
 */
export function BeforeYouMessage({
  locale,
  dict,
  headingId,
  className = '',
}: {
  locale: Locale
  dict: Dictionary
  headingId: string
  className?: string
}) {
  const entries = visibleQuestions(BEFORE_YOU_MESSAGE, locale, { showDrafts: showDraftAnswers() })
  if (entries.length === 0) {
    return null
  }
  return (
    <section aria-labelledby={headingId} className={className} data-testid="before-you-message">
      <h2 id={headingId} className="flex items-center gap-2 text-base font-semibold text-heading">
        <SparkleIcon className="h-4 w-4 text-accent-soft" />
        {dict.faq.heading}
      </h2>
      <p className="mt-1 text-sm text-ink-soft">{dict.faq.lead}</p>
      <div className="mt-3 divide-y divide-line-soft">
        {entries.map((entry) => (
          <details key={entry.id} className="group py-1.5" data-draft={entry.draft || undefined}>
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-xl px-2 py-2 font-medium text-heading transition-colors hover:bg-surface-2/80 [&::-webkit-details-marker]:hidden">
              <span>{entry.question}</span>
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                className="h-4 w-4 shrink-0 fill-current text-accent-soft transition-transform duration-200 group-open:rotate-180 group-open:text-accent"
              >
                <path d="M5.3 7.3 10 12l4.7-4.7 1.4 1.4L10 14.8 3.9 8.7z" />
              </svg>
            </summary>
            <p className="prose-plain px-2 pb-2.5 pt-1 text-sm leading-relaxed text-ink-soft">
              {entry.draft ? (
                <span className="me-2 inline-flex rounded-full bg-danger-100 px-2 py-0.5 text-xs font-semibold text-danger-700">
                  {dict.faq.draftTag}
                </span>
              ) : null}
              {entry.answer}
            </p>
          </details>
        ))}
      </div>
    </section>
  )
}

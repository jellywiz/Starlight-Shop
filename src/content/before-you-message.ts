import type { Locale } from '@/i18n/config'

/**
 * "Before you message us": the short questions a visitor tends to have before writing on
 * Instagram (payment, delivery time, exchanges, care). Shown on every product page and on
 * the Contact page (components/site/BeforeYouMessage.tsx).
 *
 * HOW TO EDIT
 * - Change the text between the quotes; keep all three languages filled in.
 * - `draft: true` marks an answer the owner has not confirmed yet. Draft answers are shown
 *   (with a "Placeholder" tag) in local runs and Netlify deploy previews, and are HIDDEN on
 *   the live site, so nothing made up ever reaches customers. When an answer is real, set
 *   `draft: false` (or delete the line). Once no entry is a draft, the section shows live.
 * - Reorder, add or remove entries freely; `id` only needs to be unique.
 */
export type QuestionAndAnswer = {
  id: string
  question: Record<Locale, string>
  answer: Record<Locale, string>
  /** The answer is a placeholder still waiting for the owner. Hidden on the live site. */
  draft?: boolean
}

export const BEFORE_YOU_MESSAGE: QuestionAndAnswer[] = [
  {
    id: 'payment',
    question: {
      ckb: 'چۆن پارە دەدەم؟',
      ar: 'كيف أدفع؟',
      en: 'How do I pay?',
    },
    // PLACEHOLDER: waiting for the owner's answer (cash on delivery? transfer? deposit?).
    answer: {
      ckb: '[PLACEHOLDER] وەڵامی خاوەنی دوکان لێرە دادەنرێت.',
      ar: '[PLACEHOLDER] سيُضاف جواب المتجر هنا.',
      en: '[PLACEHOLDER] The shop’s answer about payment goes here (for example cash on delivery).',
    },
    draft: true,
  },
  {
    id: 'delivery-time',
    question: {
      ckb: 'گەیاندن چەند ڕۆژی پێدەچێت؟',
      ar: 'كم يستغرق التوصيل؟',
      en: 'How long does delivery take?',
    },
    // PLACEHOLDER: waiting for the owner's answer (days per city; made-to-order pieces).
    answer: {
      ckb: '[PLACEHOLDER] وەڵامی خاوەنی دوکان لێرە دادەنرێت.',
      ar: '[PLACEHOLDER] سيُضاف جواب المتجر هنا.',
      en: '[PLACEHOLDER] The shop’s answer about delivery times goes here.',
    },
    draft: true,
  },
  {
    id: 'exchanges',
    question: {
      ckb: 'دەتوانم پارچەیەک بگۆڕمەوە یان بیگەڕێنمەوە؟',
      ar: 'هل يمكنني استبدال القطعة أو إرجاعها؟',
      en: 'Can I exchange or return a piece?',
    },
    // PLACEHOLDER: waiting for the owner's answer (exchanges, returns, time limit).
    answer: {
      ckb: '[PLACEHOLDER] وەڵامی خاوەنی دوکان لێرە دادەنرێت.',
      ar: '[PLACEHOLDER] سيُضاف جواب المتجر هنا.',
      en: '[PLACEHOLDER] The shop’s answer about exchanges and returns goes here.',
    },
    draft: true,
  },
  {
    id: 'care',
    question: {
      ckb: 'چۆن ئاگام لە پارچەکەم بێت؟',
      ar: 'كيف أعتني بقطعتي؟',
      en: 'How do I look after my piece?',
    },
    // PLACEHOLDER: waiting for the owner's answer (water, perfume, storage).
    answer: {
      ckb: '[PLACEHOLDER] وەڵامی خاوەنی دوکان لێرە دادەنرێت.',
      ar: '[PLACEHOLDER] سيُضاف جواب المتجر هنا.',
      en: '[PLACEHOLDER] The shop’s care advice goes here.',
    },
    draft: true,
  },
]

/**
 * The entries to show in `locale`. Drafts only when `showDrafts` (local runs and previews);
 * an entry missing a language is skipped rather than shown half empty.
 */
export function visibleQuestions(
  entries: QuestionAndAnswer[],
  locale: Locale,
  { showDrafts }: { showDrafts: boolean },
): { id: string; question: string; answer: string; draft: boolean }[] {
  return entries
    .filter((entry) => showDrafts || !entry.draft)
    .map((entry) => ({
      id: entry.id,
      question: entry.question[locale]?.trim() ?? '',
      answer: entry.answer[locale]?.trim() ?? '',
      draft: Boolean(entry.draft),
    }))
    .filter((entry) => entry.question && entry.answer)
}

/**
 * Drafts are hidden on the live site only. Netlify's CONTEXT is read at build time
 * (next.config.ts copies it into STARLIGHT_SHOW_DRAFT_ANSWERS), so a production deploy
 * never shows them and deploy previews and local runs do.
 */
export function showDraftAnswers(): boolean {
  return process.env.STARLIGHT_SHOW_DRAFT_ANSWERS !== 'false'
}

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
    answer: {
      ckb: 'بە پارەی نەقد، کاتێک پارچەکەت پێدەگات پارە دەدەیت.',
      ar: 'نقدًا عند الاستلام: تدفع عندما تصلك القطعة.',
      en: 'In cash, when your piece is delivered.',
    },
  },
  {
    id: 'delivery-time',
    question: {
      ckb: 'گەیاندن چەند ڕۆژی پێدەچێت؟',
      ar: 'كم يستغرق التوصيل؟',
      en: 'How long does delivery take?',
    },
    answer: {
      ckb: 'گەیاندن ٢ بۆ ٣ ڕۆژی پێدەچێت.',
      ar: 'يستغرق التوصيل من يومين إلى ثلاثة أيام.',
      en: 'Delivery takes 2–3 days.',
    },
  },
  {
    id: 'returns',
    question: {
      ckb: 'دەتوانم پارچەیەک بگەڕێنمەوە؟',
      ar: 'هل يمكنني إرجاع القطعة؟',
      en: 'Can I return a piece?',
    },
    answer: {
      ckb: 'ببورە، پارچەکان ناگەڕێنرێنەوە. پێش داواکردن سەیری وێنە و وردەکارییەکان بکە، و هەر پرسیارێکت هەیە لە ئینستاگرام لێمان بپرسە.',
      ar: 'عذرًا، لا نقبل الإرجاع. تحقّق من الصور والتفاصيل قبل الطلب، واسألنا على إنستغرام عن أي شيء.',
      en: 'Sorry, we don’t accept returns. Please check the photos and details before you order, and ask us anything on Instagram.',
    },
  },
  {
    id: 'care',
    question: {
      ckb: 'چۆن ئاگام لە پارچەکەم بێت؟',
      ar: 'كيف أعتني بقطعتي؟',
      en: 'How do I look after my piece?',
    },
    answer: {
      ckb: 'دووری بخەرەوە لە ئاو و بۆن (عەتر)، و لە شوێنێکی وشک و جیا هەڵیبگرە.',
      ar: 'أبعدها عن الماء والعطر، واحفظها في مكان جاف وبشكل منفصل.',
      en: 'Keep it away from water and perfume, and store it somewhere dry, on its own.',
    },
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

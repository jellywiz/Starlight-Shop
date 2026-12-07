/**
 * Email for "Forgot password?" only, through Resend's free plan (3,000 emails a month).
 * Switched on by RESEND_API_KEY on the host; without it there is no email and the reset
 * link stays hidden (recovery is then the maintainer script, docs/operations.md).
 *
 * EMAIL_FROM is the sender address. Until a domain is verified in Resend, only
 * "onboarding@resend.dev" works, and it can only send to the email address the Resend
 * account was created with, so the account must be created with the owner's sign-in email
 * (docs/deployment.md).
 */
export type EmailSettings = { apiKey: string; fromAddress: string; fromName: string }

export const DEFAULT_FROM_ADDRESS = 'onboarding@resend.dev'
export const FROM_NAME = 'Starlight Jewellery'

export function emailSettings(): EmailSettings | null {
  const apiKey = process.env.RESEND_API_KEY?.trim()
  if (!apiKey) {
    return null
  }
  return {
    apiKey,
    fromAddress: process.env.EMAIL_FROM?.trim() || DEFAULT_FROM_ADDRESS,
    fromName: FROM_NAME,
  }
}

export const passwordResetEnabled = (): boolean => emailSettings() !== null

/** How long a reset link works. */
export const RESET_LINK_HOURS = 1

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

export const RESET_SUBJECT =
  'Starlight Jewellery: reset your password · گۆڕینی وشەی نهێنی · إعادة تعيين كلمة المرور'

/**
 * The reset email in Kurdish, Arabic and English (she may have the admin in any of them),
 * each with the same link. Plain markup: email apps strip styles.
 */
export function resetEmailHtml(link: string): string {
  const url = escapeHtml(link)
  const block = (dir: 'rtl' | 'ltr', lines: string[], button: string) =>
    `<div dir="${dir}" style="margin:0 0 24px;font-family:sans-serif;font-size:16px;line-height:1.6">` +
    lines.map((line) => `<p style="margin:0 0 8px">${line}</p>`).join('') +
    `<p style="margin:12px 0"><a href="${url}" style="display:inline-block;padding:10px 18px;border-radius:999px;background:#482044;color:#ffffff;text-decoration:none">${button}</a></p>` +
    '</div>'
  return [
    block(
      'rtl',
      [
        'داوای گۆڕینی وشەی نهێنی کرا بۆ بەڕێوەبردنی ماڵپەڕی Starlight Jewellery.',
        `ئەم بەستەرە بۆ ماوەی ${RESET_LINK_HOURS} کاتژمێر کار دەکات. ئەگەر تۆ داوات نەکردووە، ئەم ئیمەیڵە پشتگوێ بخە.`,
      ],
      'وشەی نهێنی نوێ دابنێ',
    ),
    block(
      'rtl',
      [
        'طُلبت إعادة تعيين كلمة المرور لإدارة موقع Starlight Jewellery.',
        `يعمل هذا الرابط لمدة ${RESET_LINK_HOURS} ساعة. إن لم تطلبي ذلك فتجاهلي هذه الرسالة.`,
      ],
      'تعيين كلمة مرور جديدة',
    ),
    block(
      'ltr',
      [
        'A password reset was requested for the Starlight Jewellery admin.',
        `This link works for ${RESET_LINK_HOURS} hour. If you did not ask for it, ignore this email.`,
      ],
      'Set a new password',
    ),
    `<p dir="ltr" style="font-family:sans-serif;font-size:13px;color:#666">${url}</p>`,
  ].join('')
}

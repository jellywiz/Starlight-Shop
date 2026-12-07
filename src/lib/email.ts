/**
 * Email for "Forgot password?" only. Two ways, set once on the host, both free:
 *
 *  - Gmail (preferred): SMTP_USER = a Gmail address, SMTP_PASS = its 16-letter "app
 *    password". Sends to ANY admin's address, about 500 emails a day, no domain needed.
 *    (SMTP_HOST / SMTP_PORT for another provider; default smtp.gmail.com:465.)
 *  - Resend: RESEND_API_KEY. Without a verified domain (EMAIL_FROM) its test sender only
 *    reaches the address the Resend account was made with, so it suits one admin only.
 *
 * Gmail wins when both are set. With neither, there is no email and the reset link stays
 * hidden (recovery is then the maintainer script, docs/operations.md).
 */
export type EmailSettings =
  | {
      kind: 'smtp'
      host: string
      port: number
      user: string
      pass: string
      fromAddress: string
      fromName: string
    }
  | { kind: 'resend'; apiKey: string; fromAddress: string; fromName: string }

export const DEFAULT_FROM_ADDRESS = 'onboarding@resend.dev'
export const DEFAULT_SMTP_HOST = 'smtp.gmail.com'
export const DEFAULT_SMTP_PORT = 465
export const FROM_NAME = 'Starlight Jewellery'

const read = (name: string) => process.env[name]?.trim() || undefined

export function emailSettings(): EmailSettings | null {
  const user = read('SMTP_USER')
  // Google shows app passwords in groups of four ("abcd efgh ijkl mnop"); spaces are not
  // part of it.
  const pass = read('SMTP_PASS')?.replace(/\s+/g, '')
  if (user && pass) {
    const port = Number(read('SMTP_PORT') ?? DEFAULT_SMTP_PORT)
    return {
      kind: 'smtp',
      host: read('SMTP_HOST') ?? DEFAULT_SMTP_HOST,
      port: Number.isInteger(port) && port > 0 ? port : DEFAULT_SMTP_PORT,
      user,
      pass,
      // Gmail sends as the signed-in account whatever is written here.
      fromAddress: read('EMAIL_FROM') ?? user,
      fromName: FROM_NAME,
    }
  }
  const apiKey = read('RESEND_API_KEY')
  if (apiKey) {
    return {
      kind: 'resend',
      apiKey,
      fromAddress: read('EMAIL_FROM') ?? DEFAULT_FROM_ADDRESS,
      fromName: FROM_NAME,
    }
  }
  return null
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

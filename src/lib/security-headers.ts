/**
 * Security headers (improvements P2-13). Read by next.config.ts at build time, so the
 * storage address comes from the build's MEDIA_PUBLIC_BASE_URL.
 *
 * - The public site gets an enforced Content Security Policy.
 * - The admin (/admin) gets the same protections that cannot break it (no framing by
 *   other sites, no plugins, no <base> rewriting) enforced, and the full policy as
 *   Report-Only: violations show in the browser console without blocking anything,
 *   so it can be tightened once it has run clean for a while.
 *
 * Next.js writes its page data as inline <script> tags and the site sets the theme with
 * one before first paint, so scripts need 'unsafe-inline' (nonces would make every page
 * dynamic and lose the page cache). The AI helpers call Gemini/Claude from the server,
 * so the browser only ever talks to this site.
 */

export type SecurityHeaderOptions = {
  /** MEDIA_PUBLIC_BASE_URL: product photos are served straight from the bucket. */
  mediaBaseUrl?: string
  /** `next dev` needs eval for React's debugging tools. */
  dev?: boolean
  /** Deployed over HTTPS (Netlify): add upgrade-insecure-requests. */
  https?: boolean
}

type Header = { key: string; value: string }

/** The origin (scheme + host + port) of a URL, or null when it is missing or invalid. */
export function originOf(url: string | undefined): string | null {
  if (!url) return null
  try {
    const { origin } = new URL(url)
    return origin === 'null' ? null : origin
  } catch {
    return null
  }
}

/**
 * Hosted builds must know the storage origin, or the enforced img-src would block every
 * product photo. Throws (failing the build) instead of deploying such a policy.
 */
export function requireMediaOrigin(mediaBaseUrl: string | undefined): string {
  const origin = originOf(mediaBaseUrl)
  if (!origin) {
    throw new Error(
      'MEDIA_PUBLIC_BASE_URL is missing or not a valid URL at build time; the Content ' +
        'Security Policy needs its origin so product photos can load. Make sure it is set ' +
        'for Builds (not only Functions) on Netlify.',
    )
  }
  return origin
}

/** Directives that are safe to enforce everywhere, the admin included. */
const BASELINE = ["frame-ancestors 'self'", "object-src 'none'", "base-uri 'self'"]

export function contentSecurityPolicy({ mediaBaseUrl, dev, https }: SecurityHeaderOptions = {}) {
  const media = originOf(mediaBaseUrl)
  const directives = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ''}`,
    "style-src 'self' 'unsafe-inline'",
    // blob: and data: cover the admin's photo preview and adjust tools.
    `img-src 'self' data: blob:${media ? ` ${media}` : ''}`,
    `media-src 'self' blob:${media ? ` ${media}` : ''}`,
    "font-src 'self' data:",
    "connect-src 'self'",
    "worker-src 'self' blob:",
    "manifest-src 'self'",
    "form-action 'self'",
    ...BASELINE,
    ...(https ? ['upgrade-insecure-requests'] : []),
  ]
  return directives.join('; ')
}

export function securityHeaders(options: SecurityHeaderOptions = {}) {
  const csp = contentSecurityPolicy(options)
  const common: Header[] = [
    // One year on this host only: subdomains of a custom domain may not all be on HTTPS.
    // Only when deployed, so a local run behind a self-signed HTTPS proxy never pins it.
    ...(options.https ? [{ key: 'Strict-Transport-Security', value: 'max-age=31536000' }] : []),
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    // Photo uploads use a plain file picker, which needs no camera permission.
    {
      key: 'Permissions-Policy',
      value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
    },
    { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  ]
  return {
    /** Everything except the admin. */
    site: [...common, { key: 'Content-Security-Policy', value: csp }],
    admin: [
      ...common,
      { key: 'Content-Security-Policy', value: BASELINE.join('; ') },
      { key: 'Content-Security-Policy-Report-Only', value: csp },
    ],
  }
}

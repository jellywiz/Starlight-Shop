import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'

import { originOf, securityHeaders } from './src/lib/security-headers'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const isHostedBuild =
  process.env.NETLIFY === 'true' || process.env.REQUIRE_S3_STORAGE === 'true'
if (isHostedBuild && !originOf(process.env.MEDIA_PUBLIC_BASE_URL)) {
  throw new Error(
    'MEDIA_PUBLIC_BASE_URL must be set to a valid HTTPS origin at build time so Content-Security-Policy img-src allows product photos',
  )
}

const security = securityHeaders({
  mediaBaseUrl: process.env.MEDIA_PUBLIC_BASE_URL,
  dev: process.env.NODE_ENV !== 'production',
  https: Boolean(process.env.NETLIFY),
})

const nextConfig: NextConfig = {
  // Product images are served as pregenerated variants straight from storage; the
  // Next.js image optimizer is intentionally not used (see spec section 11).
  images: {
    unoptimized: true,
  },
  poweredByHeader: false,
  env: {
    // "Before you message us" placeholder answers (src/content/before-you-message.ts) stay
    // off the live site: hidden in Netlify's production build, shown in previews and locally.
    STARLIGHT_SHOW_DRAFT_ANSWERS:
      process.env.NETLIFY === 'true' && process.env.CONTEXT === 'production' ? 'false' : 'true',
  },
  // Do not write AGENTS.md / CLAUDE.md into the repository on every `next dev`.
  agentRules: false,
  experimental: {
    // Turbopack's persistent build cache can serialize server environment values.
    // Keep Netlify secret scanning enabled without producing that cache artifact.
    // This does not disable Next.js page/data caching or browser asset caching.
    turbopackFileSystemCacheForBuild: false,
  },
  async headers() {
    return [
      // Security headers (src/lib/security-headers.ts): the admin's full CSP is
      // report-only for now.
      { source: '/((?!admin(?:/|$)).*)', headers: security.site },
      { source: '/admin', headers: security.admin },
      { source: '/admin/:path*', headers: security.admin },
      {
        // Long-lived caching for versioned brand assets (logo, favicons).
        source: '/brand/(.*)',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=604800, stale-while-revalidate=86400' },
        ],
      },
    ]
  },
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }
    return webpackConfig
  },
  turbopack: {
    root: path.resolve(dirname),
  },
}

const withPayloadConfig = withPayload(nextConfig, { devBundleServerPackages: false })

/**
 * withPayload adds `Accept-CH` + `Critical-CH: Sec-CH-Prefers-Color-Scheme` to every
 * route so the admin can render in the visitor's colour scheme. `Critical-CH` makes
 * Chrome restart the first navigation to the origin with the hint attached — a whole
 * extra round trip (and a second render) before anything is shown. The public site
 * chooses its theme in the page and never reads the hint, so the restart is cancelled
 * there; the admin keeps Payload's headers.
 */
const config: NextConfig = {
  ...withPayloadConfig,
  async headers() {
    const rules = (await withPayloadConfig.headers?.()) ?? []
    return [
      ...rules,
      {
        source: '/((?!admin|api).*)',
        headers: [{ key: 'Critical-CH', value: '' }],
      },
    ]
  },
}

export default config

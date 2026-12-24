import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { nodemailerAdapter } from '@payloadcms/email-nodemailer'
import { resendAdapter } from '@payloadcms/email-resend'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { uniqueIndex } from '@payloadcms/db-postgres/drizzle/pg-core'
import { s3Storage } from '@payloadcms/storage-s3'
import type { SupportedLanguages } from '@payloadcms/translations'
import { ar } from '@payloadcms/translations/languages/ar'
import { en } from '@payloadcms/translations/languages/en'
import { buildConfig } from 'payload'
import sharp from 'sharp'

import { Categories } from '@/collections/Categories'
import { Customers } from '@/collections/Customers'
import { DeliveryCities } from '@/collections/DeliveryCities'
import { LoginThrottle } from '@/collections/LoginThrottle'
import { Media, MAX_UPLOAD_BYTES } from '@/collections/Media'
import { Products } from '@/collections/Products'
import { Redirects } from '@/collections/Redirects'
import { Sections } from '@/collections/Sections'
import { Users } from '@/collections/Users'
import { catalogEndpoint } from '@/endpoints/catalog'
import { deliveryCitiesEndpoint } from '@/endpoints/deliveryCities'
import { favouritesEndpoint } from '@/endpoints/favourites'
import { EnquiryTaps } from '@/collections/EnquiryTaps'
import { captionEndpoint } from '@/endpoints/caption'
import { enquiryEndpoint } from '@/endpoints/enquiry'
import { suggestProductEndpoint } from '@/endpoints/suggestProduct'
import { translateEndpoint } from '@/endpoints/translate'
import { ShopSettings } from '@/globals/ShopSettings'
import { payloadCkb } from '@/i18n/admin/payload-ckb'
import { SCHEMA_NAME, withHandledConnectionFailure } from '@/lib/db'
import { emailSettings } from '@/lib/email'
import { databaseUri, env, payloadSecret, s3Settings, siteUrl } from '@/lib/env'
import { lockCollectionApi, lockGlobalApi } from '@/lib/public-api'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const s3 = s3Settings()
const origin = siteUrl()
const mail = emailSettings()

export default buildConfig({
  serverURL: origin,
  secret: payloadSecret(),
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
    meta: {
      titleSuffix: ' · Starlight Jewellery admin',
      icons: [
        { rel: 'icon', type: 'image/png', url: '/brand/favicon-32.png' },
        { rel: 'apple-touch-icon', sizes: '180x180', url: '/brand/apple-touch-icon.png' },
      ],
      // "Add to Home Screen" on the owner's iPad opens the admin full screen like an app
      // (A5, docs/improvements.md); public/admin.webmanifest describes it.
      manifest: '/admin.webmanifest',
      appleWebApp: { capable: true, title: 'Starlight admin', statusBarStyle: 'default' },
    },
    // Light and dark Starlight themes (src/app/(payload)/custom.scss); the owner picks
    // Light / Dark / Auto in the menu (src/components/admin/AppearanceSwitch.tsx), and
    // src/app/(payload)/layout.tsx keeps the blank page dark on dark devices before hydration.
    theme: 'all',
    components: {
      graphics: {
        Logo: '@/components/admin/Logo#Logo',
        Icon: '@/components/admin/Logo#Icon',
      },
      // Task-based home instead of Payload's collection cards (docs/decisions.md).
      views: {
        dashboard: { Component: '@/components/admin/Home#Home' },
      },
      afterNavLinks: ['@/components/admin/NavExtras#NavExtras'],
      // Hides "Forgot password?" while email is not set up (src/lib/email.ts).
      beforeLogin: ['@/components/admin/ResetLinkVisibility#ResetLinkVisibility'],
    },
    dateFormat: 'yyyy-MM-dd HH:mm',
    // No third-party requests from the admin (Gravatar would leak the owner's email hash).
    avatar: 'default',
  },
  // "Forgot password?" emails only (src/lib/email.ts): Gmail (or other SMTP) or Resend;
  // none until one is set on the host.
  ...(mail?.kind === 'smtp'
    ? {
        email: nodemailerAdapter({
          defaultFromAddress: mail.fromAddress,
          defaultFromName: mail.fromName,
          // No connection at start-up (every cold start would pay for it); a wrong
          // password shows when an email is sent, in the log and to the person asking.
          skipVerify: true,
          transportOptions: {
            host: mail.host,
            port: mail.port,
            secure: mail.port === 465,
            auth: { user: mail.user, pass: mail.pass },
            connectionTimeout: 10_000,
            greetingTimeout: 10_000,
            socketTimeout: 20_000,
          },
        }),
      }
    : mail?.kind === 'resend'
      ? {
          email: resendAdapter({
            apiKey: mail.apiKey,
            defaultFromAddress: mail.fromAddress,
            defaultFromName: mail.fromName,
          }),
        }
      : {}),
  // The generated REST API is for the owner only; visitors use the pages and the bounded
  // public endpoints below (P2-12, src/lib/public-api.ts, docs/decisions.md).
  collections: [
    Products,
    Categories,
    Sections,
    DeliveryCities,
    Customers,
    Media,
    Redirects,
    Users,
    LoginThrottle,
    EnquiryTaps,
  ].map(lockCollectionApi),
  globals: [ShopSettings].map(lockGlobalApi),
  // No request, REST or server-side, populates relations deeper than two levels (the site
  // reads at depth 0 or 1). Payload's default is 10.
  maxDepth: 2,
  // Content translations are explicit per-language fields on one form (src/fields/translated.ts),
  // not Payload locales, so the admin has no locale switcher (docs/decisions.md).
  // The admin interface is in English, Arabic or Sorani Kurdish, chosen in the menu or on the
  // account page and kept in the payload-lng cookie (docs/decisions.md); a browser set to
  // Arabic starts in Arabic. Kurdish is not one of Payload's languages, so its built-in words
  // come from src/i18n/admin/payload-ckb.ts and the layout marks it right-to-left.
  i18n: {
    fallbackLanguage: 'en',
    supportedLanguages: { en, ar, ckb: payloadCkb } as SupportedLanguages,
  },
  endpoints: [
    catalogEndpoint,
    deliveryCitiesEndpoint,
    favouritesEndpoint,
    translateEndpoint,
    suggestProductEndpoint,
    captionEndpoint,
    enquiryEndpoint,
  ],
  graphQL: {
    disable: true,
  },
  cors: [origin],
  csrf: [origin],
  upload: {
    limits: {
      fileSize: MAX_UPLOAD_BYTES,
    },
  },
  sharp,
  db: withHandledConnectionFailure(
    postgresAdapter({
      pool: {
        connectionString: databaseUri(),
        max: env.isProduction ? 3 : 10,
        // On the serverless host a container serves many requests in a row; opening a new
        // TLS connection to the pooler for each of them costs several round trips, so
        // idle connections are kept for a few minutes (below the host's 350 s NAT limit,
        // after which a silent drop would be worse than a reconnect).
        idleTimeoutMillis: env.isProduction ? 240_000 : 10_000,
        connectionTimeoutMillis: 10_000,
        keepAlive: true,
      },
      schemaName: SCHEMA_NAME,
      migrationDir: path.resolve(dirname, 'migrations'),
      // Schema changes are applied through committed migrations only (spec section 6).
      push: false,
      afterSchemaInit: [
        ({ schema, extendTable }) => {
          // Unique normalized delivery-city name per language at database level (spec
          // section 6 "City delivery data"); the hook gives the friendly message first.
          extendTable({
            table: schema.tables.cities,
            extraConfig: (table) => ({
              cities_normalized_name_ckb_unique: uniqueIndex(
                'cities_normalized_name_ckb_unique',
              ).on(table.normalizedName_ckb),
              cities_normalized_name_ar_unique: uniqueIndex('cities_normalized_name_ar_unique').on(
                table.normalizedName_ar,
              ),
              cities_normalized_name_en_unique: uniqueIndex('cities_normalized_name_en_unique').on(
                table.normalizedName_en,
              ),
            }),
          })
          return schema
        },
      ],
    }),
  ),
  plugins: [
    s3Storage({
      enabled: s3 !== null,
      alwaysInsertFields: true,
      bucket: s3?.bucket ?? 'unconfigured',
      config: {
        endpoint: s3?.endpoint ?? 'http://localhost',
        region: s3?.region ?? 'us-east-1',
        forcePathStyle: true,
        credentials: {
          accessKeyId: s3?.accessKeyId ?? '',
          secretAccessKey: s3?.secretAccessKey ?? '',
        },
      },
      collections: {
        media: {
          prefix: 'products',
          // Files are public marketing assets served straight from the bucket.
          disablePayloadAccessControl: true,
          generateFileURL: ({ filename: name, prefix }) =>
            `${s3?.publicBaseUrl ?? ''}/${prefix ? `${prefix.replace(/\/+$/, '')}/` : ''}${name}`,
        },
      },
    }),
  ],
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
})

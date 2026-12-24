import { randomBytes } from 'node:crypto'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { fileTypeFromBuffer } from 'file-type'
import type { CollectionConfig, PayloadRequest } from 'payload'
import { APIError } from 'payload'
import sharp, { type Metadata as SharpMetadata } from 'sharp'

import { anyone, ownerOnly } from '@/access'
import { type AdminLanguage, adminLabel, adminText, requestLanguage } from '@/i18n/admin'
import { SIMPLE_DOCUMENT_VIEW } from '@/lib/admin'
import { mediaCacheHeaders } from '@/hooks/mediaCache'
import { blurPreview } from '@/lib/media-preview'
import { revalidateAfterDelete, revalidateMediaAfterChange } from '@/hooks/revalidate'
import { MAX_UPLOAD_BYTES, MAX_UPLOAD_PIXELS } from '@/lib/upload-limits'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

/** Upload limits (spec section 11): 3 MB and 20 megapixels per image. */
export { MAX_UPLOAD_BYTES, MAX_UPLOAD_PIXELS } from '@/lib/upload-limits'

const ALLOWED: Record<string, { ext: string; mime: string }> = {
  'image/jpeg': { ext: 'jpg', mime: 'image/jpeg' },
  'image/png': { ext: 'png', mime: 'image/png' },
  'image/webp': { ext: 'webp', mime: 'image/webp' },
}

/**
 * A plain, public API error rather than a field-level ValidationError: the admin's upload
 * field does not display field messages, so a ValidationError only ever surfaces as
 * "The following field is invalid: file". A public APIError shows the reason in the toast.
 */
function uploadError(message: string): Error {
  return new APIError(message, 400, undefined, true)
}

const MAX_UPLOAD_MB = MAX_UPLOAD_BYTES / (1024 * 1024)

/** Rough size of the uploaded body, for the "too large" message (multipart requests only). */
function requestMegabytes(req: PayloadRequest): string | null {
  const header = typeof req.headers?.get === 'function' ? req.headers.get('content-length') : null
  const bytes = header ? Number.parseInt(header, 10) : Number.NaN
  return Number.isFinite(bytes) && bytes > 0 ? (bytes / (1024 * 1024)).toFixed(1) : null
}

/**
 * Validates and sanitizes an incoming file BEFORE Payload stores it:
 *  - the real (decoded) type must be JPEG, PNG or WebP regardless of the declared type;
 *  - size and pixel limits are enforced with a clear message;
 *  - EXIF/ICC metadata is removed by re-encoding through sharp (orientation is applied
 *    first so photos do not rotate);
 *  - the object key is randomized to avoid collisions and to version replaced files.
 */
async function sanitizeUpload(req: PayloadRequest): Promise<void> {
  const file = req.file
  if (!file || !file.data) {
    return
  }
  const lang = requestLanguage(req)
  // The multipart parser stops reading at `upload.limits.fileSize` and flags the file as
  // truncated instead of rejecting it, so an oversized upload arrives here at exactly the
  // limit. Treat that as "too large" rather than letting it fail later as a broken image.
  const truncated = (file as { truncated?: boolean }).truncated === true
  if (truncated || file.size > MAX_UPLOAD_BYTES || file.data.length > MAX_UPLOAD_BYTES) {
    const approx = truncated ? requestMegabytes(req) : (file.size / (1024 * 1024)).toFixed(1)
    throw uploadError(
      adminText(lang, 'media.error.tooLarge', {
        limit: MAX_UPLOAD_MB,
        approx: approx ? adminText(lang, 'media.error.tooLargeApprox', { size: approx }) : '',
      }),
    )
  }
  const detected = await fileTypeFromBuffer(file.data)
  const allowed = detected ? ALLOWED[detected.mime] : undefined
  if (!detected || !allowed) {
    throw uploadError(adminText(lang, 'media.error.type'))
  }

  // Read the header only, without sharp's pixel limit: the limit is checked explicitly
  // below so an oversized image is reported with its dimensions, not as "undecodable".
  let metadata: SharpMetadata
  try {
    metadata = await sharp(file.data, { failOn: 'error', limitInputPixels: false }).metadata()
  } catch {
    throw uploadError(adminText(lang, 'media.error.decode'))
  }
  const width = metadata.width ?? 0
  const height = metadata.height ?? 0
  if (width === 0 || height === 0) {
    throw uploadError(adminText(lang, 'media.error.dimensions'))
  }
  if (width * height > MAX_UPLOAD_PIXELS) {
    throw uploadError(
      adminText(lang, 'media.error.pixels', {
        width,
        height,
        limit: MAX_UPLOAD_PIXELS / 1_000_000,
      }),
    )
  }

  // Apply the EXIF orientation, then re-encode without metadata.
  const image = sharp(file.data, { failOn: 'error', limitInputPixels: MAX_UPLOAD_PIXELS }).rotate()
  let output: Buffer
  try {
    switch (allowed.mime) {
      case 'image/jpeg':
        output = await image.jpeg({ quality: 90, mozjpeg: true }).toBuffer()
        break
      case 'image/png':
        output = await image.png({ compressionLevel: 9 }).toBuffer()
        break
      default:
        output = await image.webp({ quality: 90 }).toBuffer()
    }
  } catch {
    throw uploadError(adminText(lang, 'media.error.process'))
  }

  file.data = output
  file.size = output.length
  file.mimetype = allowed.mime
  file.name = `${randomBytes(12).toString('hex')}.${allowed.ext}`
}

type Reference = { collection: string; label: string }

/**
 * Returns everything that uses this file now: a product's published content, its latest
 * saved draft, a happy customer, and the shop logo. Older saved copies of a product do
 * not block deletion (P2-15): the database drops their link to the photo on its own
 * (`_products_v_rels` ON DELETE CASCADE), so a photo she removed from a piece can be
 * deleted without leaving anything broken on the site.
 */
async function findReferences(
  req: PayloadRequest,
  mediaId: number | string,
  lang: AdminLanguage,
): Promise<Reference[]> {
  const refs: Reference[] = []
  const { payload } = req

  const using = { photos: { in: [mediaId] } }
  // Run inside the current transaction (`req`) so deletion checks share the connection
  // pool cleanly (P2-11).
  const published = await payload.find({
    collection: 'products',
    where: using,
    depth: 0,
    limit: 5,
    pagination: false,
    overrideAccess: true,
    draft: false,
    select: { adminTitle: true, slug: true },
    req,
  })
  const latest = await payload.find({
    collection: 'products',
    where: using,
    depth: 0,
    limit: 5,
    pagination: false,
    overrideAccess: true,
    draft: true,
    select: { adminTitle: true, slug: true },
    req,
  })
  const seen = new Set<string>()
  for (const doc of [...published.docs, ...latest.docs]) {
    if (seen.has(String(doc.id))) {
      continue
    }
    seen.add(String(doc.id))
    const label = doc.adminTitle || doc.slug || `id ${doc.id}`
    refs.push({
      collection: 'products',
      label: adminText(lang, 'media.ref.product', { name: label }),
    })
  }

  const customers = await payload.find({
    collection: 'customers',
    where: { photo: { equals: mediaId } },
    depth: 0,
    limit: 5,
    pagination: false,
    overrideAccess: true,
    select: { adminTitle: true },
    req,
  })
  for (const doc of customers.docs) {
    refs.push({
      collection: 'customers',
      label: adminText(lang, 'media.ref.customer', { name: doc.adminTitle || `id ${doc.id}` }),
    })
  }

  const settings = await payload.findGlobal({
    slug: 'shop-settings',
    depth: 0,
    overrideAccess: true,
    req,
  })
  const logo = settings?.logo
  const logoId = typeof logo === 'object' && logo !== null ? logo.id : logo
  if (logoId !== undefined && logoId !== null && String(logoId) === String(mediaId)) {
    refs.push({ collection: 'shop-settings', label: adminText(lang, 'media.ref.logo') })
  }
  return refs
}

export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: adminLabel('media.singular'), plural: adminLabel('media.plural') },
  admin: {
    ...SIMPLE_DOCUMENT_VIEW,
    group: adminLabel('group.catalog'),
    // `preview` (the photo as a picture card, A7) leads; custom.scss shows the list as a grid.
    defaultColumns: ['preview', 'altText', 'updatedAt'],
    listSearchableFields: ['altText', 'filename'],
    description: adminLabel('media.help'),
  },
  access: {
    read: anyone,
    create: ownerOnly,
    update: ownerOnly,
    delete: ownerOnly,
  },
  upload: {
    // Local disk is used in development only; production uses the S3 storage plugin.
    staticDir: process.env.MEDIA_DIR
      ? path.resolve(process.env.MEDIA_DIR)
      : path.resolve(dirname, '../../media'),
    mimeTypes: Object.keys(ALLOWED),
    imageSizes: [
      // Width-bound variants; smaller originals are not enlarged (a size is null when the
      // original is smaller than it, see Payload's `withoutEnlargement` default).
      { name: 'w320', width: 320 },
      { name: 'w640', width: 640 },
      { name: 'w1280', width: 1280 },
    ],
    adminThumbnail: 'w320',
    crop: false,
    focalPoint: false,
    displayPreview: true,
    withMetadata: false,
  },
  hooks: {
    beforeChange: [
      // The blurred stand-in travels with the image (made from the sanitized file).
      async ({ data, req }) => {
        if (req.file?.data) {
          try {
            data.blurDataUrl = await blurPreview(req.file.data)
          } catch (error) {
            req.payload.logger.warn(`[media] no blur preview: ${String(error)}`)
            data.blurDataUrl = null
          }
        }
        return data
      },
    ],
    afterChange: [mediaCacheHeaders, revalidateMediaAfterChange],
    afterDelete: [revalidateAfterDelete],
    beforeOperation: [
      async ({ operation, req }) => {
        if (operation === 'create' || operation === 'update') {
          await sanitizeUpload(req)
        }
      },
    ],
    beforeDelete: [
      async ({ id, req }) => {
        const lang = requestLanguage(req)
        const refs = await findReferences(req, id, lang)
        if (refs.length > 0) {
          const list = refs
            .slice(0, 3)
            .map((r) => r.label)
            .join(adminText(lang, 'common.listSeparator'))
          throw new APIError(adminText(lang, 'media.error.inUse', { list }), 400, undefined, true)
        }
      },
    ],
  },
  fields: [
    {
      // List column only: the photo as a picture card that opens it (or picks it in the
      // product form's "Choose from existing" drawer). No database column, no form field.
      name: 'preview',
      type: 'ui',
      label: adminLabel('media.preview.label'),
      admin: {
        components: { Cell: '@/components/admin/MediaCardCell#MediaCardCell' },
        disableBulkEdit: true,
      },
    },
    {
      // Preview, browser-side reduction of large photos and upload progress
      // (src/components/admin/PhotoPrep.tsx).
      name: 'photoPrep',
      type: 'ui',
      admin: {
        components: { Field: '@/components/admin/PhotoPrep#PhotoPrep' },
        disableListColumn: true,
      },
    },
    {
      // Blurred stand-in shown while the photo loads; written by the hook above and by
      // `pnpm media:previews` for photos uploaded before it existed.
      name: 'blurDataUrl',
      type: 'text',
      admin: { hidden: true, disableListColumn: true },
    },
    {
      // One optional description shared by all languages (owner decision, see
      // docs/decisions.md). When empty, the site uses the product name in the page's
      // language, or the shop name for the logo.
      name: 'altText',
      type: 'text',
      label: adminLabel('media.alt.label'),
      maxLength: 200,
      admin: { description: adminLabel('media.alt.help') },
    },
  ],
}

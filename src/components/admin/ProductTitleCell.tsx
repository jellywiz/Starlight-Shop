import type { DefaultServerCellComponentProps } from 'payload'
import { formatAdminURL } from 'payload/shared'
import React from 'react'

import { adminText, requestLanguage } from '@/i18n/admin'
import { adminThumb, type MediaLike, relationIdOf } from '@/lib/admin-media'

import { QuickCopyLink } from './QuickCopyLink'
import { ThumbLinkCell } from './ThumbLinkCell'

/**
 * Product title with its cover photo in the Products list (A8), so pieces are recognised at
 * a glance. The list loads products without their photos (depth 0), so the cover is read
 * here, one small query per visible row.
 */
export async function ProductTitleCell({
  cellData,
  rowData,
  collectionSlug,
  payload,
  i18n,
}: DefaultServerCellComponentProps) {
  const lang = requestLanguage({ i18n })
  const photos = Array.isArray(rowData.photos) ? rowData.photos : []
  const coverId = relationIdOf(photos[0])
  let cover: MediaLike | null = null
  if (coverId !== null) {
    cover =
      typeof photos[0] === 'object'
        ? (photos[0] as MediaLike)
        : ((await payload
            .findByID({
              collection: 'media',
              id: coverId,
              depth: 0,
              disableErrors: true,
              // No `select`: with cloud storage the address is built on read from the file name
              // and folder, so a narrowed read returns a placeholder address that does not load.
            })
            .catch(() => null)) as MediaLike | null)
  }
  const title =
    typeof cellData === 'string' && cellData.trim()
      ? cellData
      : adminText(lang, 'products.untitled')
  const publishedSlug =
    rowData._status === 'published' && typeof rowData.slug === 'string' && rowData.slug
      ? rowData.slug
      : null
  return (
    <div className="sl-title-cell">
      <ThumbLinkCell
        variant="row"
        href={formatAdminURL({
          adminRoute: payload.config.routes.admin,
          path: `/collections/${collectionSlug}/${encodeURIComponent(String(rowData.id))}`,
        })}
        collectionSlug={collectionSlug}
        rowData={{ id: rowData.id as number | string }}
        src={adminThumb(cover)?.src ?? null}
        title={title}
        noPhoto={adminText(lang, 'photos.none')}
      />
      {publishedSlug ? (
        <QuickCopyLink
          slug={publishedSlug}
          locale={lang}
          label={adminText(lang, 'links.quickCopy')}
          copiedLabel={adminText(lang, 'links.quickCopied')}
        />
      ) : null}
    </div>
  )
}

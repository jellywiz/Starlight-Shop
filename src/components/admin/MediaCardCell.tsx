import type { DefaultServerCellComponentProps } from 'payload'
import { formatAdminURL } from 'payload/shared'
import React from 'react'

import { adminText, requestLanguage } from '@/i18n/admin'
import { adminThumb, type MediaLike } from '@/lib/admin-media'

import { ThumbLinkCell } from './ThumbLinkCell'

/**
 * Photo library as pictures (A7): the first column of the Photos list shows the photo and
 * its description instead of a random file name. custom.scss lays these rows out as a grid,
 * in the Photos list and in the product form's "Choose from existing" drawer.
 */
export function MediaCardCell({
  rowData,
  collectionSlug,
  payload,
  i18n,
}: DefaultServerCellComponentProps) {
  // Payload 3.93 also renders a ui field's Cell on the photo's edit form, without a row
  // (renderField's `key in defaultUIFieldComponentKeys` tests array indexes, not names).
  if (!rowData) {
    return null
  }
  const lang = requestLanguage({ i18n })
  const media = rowData as MediaLike & { id: number | string }
  const thumb = adminThumb(media)
  const alt = typeof media.altText === 'string' ? media.altText.trim() : ''
  return (
    <ThumbLinkCell
      variant="card"
      href={formatAdminURL({
        adminRoute: payload.config.routes.admin,
        path: `/collections/${collectionSlug}/${encodeURIComponent(String(media.id))}`,
      })}
      collectionSlug={collectionSlug}
      rowData={rowData as { id: number | string } & Record<string, unknown>}
      src={thumb?.src ?? null}
      title={alt}
      caption={alt ? undefined : adminText(lang, 'media.card.noDescription')}
      noPhoto={adminText(lang, 'photos.missing')}
    />
  )
}

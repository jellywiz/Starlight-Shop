'use client'

import { useListDrawerContext } from '@payloadcms/ui'
import Link from 'next/link'
import type { CollectionSlug } from 'payload'
import React from 'react'

type Props = {
  /** Edit page of the row's document. */
  href: string
  collectionSlug: CollectionSlug
  /** The row's document; handed to the "Choose from existing" drawer when picked there. */
  rowData: { id: number | string } & Record<string, unknown>
  src: string | null
  title: string
  caption?: string
  /** `card`: a picture tile (photo library); `row`: a small picture before the title. */
  variant: 'card' | 'row'
  /** Shown instead of the picture when there is none. */
  noPhoto: string
}

/**
 * First column of a list with a picture (A7, A8): opens the document, or, inside the
 * "Choose from existing" drawer, picks it (as Payload's own first cell does there).
 */
export function ThumbLinkCell({
  href,
  collectionSlug,
  rowData,
  src,
  title,
  caption,
  variant,
  noPhoto,
}: Props) {
  const { drawerSlug, onSelect } = useListDrawerContext()
  const content = (
    <>
      <span className="sl-thumb" aria-hidden={src ? undefined : true}>
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element -- admin thumbnail from storage
          <img src={src} alt="" loading="lazy" decoding="async" />
        ) : (
          <span className="sl-thumb__empty">{noPhoto}</span>
        )}
      </span>
      <span className="sl-thumb-cell__text">
        {title ? <span className="sl-thumb-cell__title">{title}</span> : null}
        {caption ? <span className="sl-thumb-cell__caption">{caption}</span> : null}
      </span>
    </>
  )
  const className = `sl-thumb-cell sl-thumb-cell--${variant}`

  if (drawerSlug && typeof onSelect === 'function') {
    return (
      <button
        type="button"
        className={className}
        onClick={() =>
          // The id as stored (a number here), like Payload's own first cell passes it.
          onSelect({ collectionSlug, doc: rowData, docID: rowData.id as string })
        }
      >
        {content}
      </button>
    )
  }
  return (
    <Link href={href} prefetch={false} className={className}>
      {content}
    </Link>
  )
}

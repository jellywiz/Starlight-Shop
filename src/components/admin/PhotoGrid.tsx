'use client'

import {
  DraggableSortable,
  DraggableSortableItem,
  useConfig,
  useDocumentDrawer,
  useField,
} from '@payloadcms/ui'
import React, { useCallback, useEffect, useMemo, useState } from 'react'

import { adminThumb, type MediaLike, moveItem, relationIdOf } from '@/lib/admin-media'

import { useAdminText } from './useAdminText'

type Id = number | string
type MediaDoc = MediaLike & { id: Id }

/** The product's photos field (src/collections/Products.ts). */
const PATH = 'photos'

/**
 * Product photos as a grid of large pictures (A6): the first is marked "Cover", and each
 * has finger-sized buttons for Make cover, move earlier/later, edit the description and
 * remove. Pictures can also be dragged (on an iPad: hold, then drag). Rendered above
 * Payload's own field, whose small list custom.scss hides; its "Create new" / "Choose from
 * existing" buttons and the drop zone below still add photos to the same value.
 */
export function PhotoGrid() {
  const { t } = useAdminText()
  const { value, setValue } = useField<unknown[]>({ path: PATH })
  const {
    config: {
      routes: { api },
      serverURL,
    },
  } = useConfig()

  const ids = useMemo<Id[]>(
    () =>
      Array.isArray(value) ? value.map(relationIdOf).filter((id): id is Id => id !== null) : [],
    [value],
  )
  const [docs, setDocs] = useState<Map<string, MediaDoc>>(new Map())
  const [loaded, setLoaded] = useState<Set<string>>(new Set())
  const [reload, setReload] = useState(0)

  // Load the photos not loaded yet (order changes need no request).
  const idKey = [...ids].map(String).sort().join(',')
  useEffect(() => {
    const missing = idKey ? idKey.split(',').filter((id) => !loaded.has(id) || reload > 0) : []
    if (missing.length === 0) {
      return
    }
    const controller = new AbortController()
    const query = new URLSearchParams({
      depth: '0',
      limit: String(missing.length),
      'where[id][in]': missing.join(','),
    })
    fetch(`${serverURL ?? ''}${api}/media?${query}`, {
      credentials: 'include',
      signal: controller.signal,
    })
      .then((response) => (response.ok ? response.json() : { docs: [] }))
      .then((data: { docs?: MediaDoc[] }) => {
        setDocs((current) => {
          const next = new Map(current)
          for (const doc of data.docs ?? []) {
            next.set(String(doc.id), doc)
          }
          return next
        })
        setLoaded((current) => new Set([...current, ...missing]))
        setReload(0)
      })
      .catch(() => {
        /* aborted or offline: the tiles keep their placeholders */
      })
    return () => controller.abort()
    // `loaded` is read, not a trigger: it only grows after a load.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idKey, reload, api, serverURL])

  const reorder = useCallback(
    (from: number, to: number) => setValue(moveItem(ids, from, to)),
    [ids, setValue],
  )
  const remove = useCallback(
    (index: number) => setValue(ids.filter((_, i) => i !== index)),
    [ids, setValue],
  )

  if (ids.length === 0) {
    return null
  }

  return (
    <div className="sl-photo-grid">
      <p className="sl-photo-grid__hint">{t('photos.hint')}</p>
      <DraggableSortable
        className="sl-photo-grid__list"
        ids={ids.map(String)}
        onDragEnd={({ moveFromIndex, moveToIndex }) => reorder(moveFromIndex, moveToIndex)}
      >
        {ids.map((id, index) => (
          <PhotoTile
            key={String(id)}
            id={id}
            index={index}
            count={ids.length}
            doc={docs.get(String(id))}
            loading={!loaded.has(String(id))}
            onMove={reorder}
            onRemove={remove}
            onEdited={() => setReload((n) => n + 1)}
          />
        ))}
      </DraggableSortable>
    </div>
  )
}

function PhotoTile({
  id,
  index,
  count,
  doc,
  loading,
  onMove,
  onRemove,
  onEdited,
}: {
  id: Id
  index: number
  count: number
  doc: MediaDoc | undefined
  loading: boolean
  onMove: (from: number, to: number) => void
  onRemove: (index: number) => void
  onEdited: () => void
}) {
  const { t } = useAdminText()
  const [DocumentDrawer, , { openDrawer }] = useDocumentDrawer({
    collectionSlug: 'media',
    id: id as number,
  })
  const thumb = adminThumb(doc)
  const number = index + 1
  const alt = doc?.altText?.trim() || t('photos.number', { number })

  return (
    <DraggableSortableItem id={String(id)}>
      {(sortable) => (
        <div
          ref={sortable.setNodeRef}
          className={`sl-photo-tile${index === 0 ? ' sl-photo-tile--cover' : ''}${
            sortable.isDragging ? ' sl-photo-tile--dragging' : ''
          }`}
          style={{ transform: sortable.transform, transition: sortable.transition }}
          data-photo-id={String(id)}
        >
          <div
            className="sl-photo-tile__picture"
            {...sortable.attributes}
            {...sortable.listeners}
            aria-label={t('photos.dragLabel', { number })}
          >
            {thumb ? (
              // eslint-disable-next-line @next/next/no-img-element -- admin thumbnail from storage
              <img src={thumb.src} alt={alt} draggable={false} />
            ) : (
              <span className="sl-photo-tile__placeholder">
                {loading ? t('photos.loading') : t('photos.missing')}
              </span>
            )}
            {index === 0 ? <span className="sl-photo-tile__cover">{t('photos.cover')}</span> : null}
            <span className="sl-photo-tile__number" aria-hidden="true">
              {number}
            </span>
          </div>
          <div className="sl-photo-tile__actions">
            {index > 0 ? (
              <button
                type="button"
                className="sl-photo-tile__make-cover"
                onClick={() => onMove(index, 0)}
              >
                {t('photos.makeCover')}
              </button>
            ) : null}
            <div className="sl-photo-tile__row">
              <button
                type="button"
                className="sl-photo-tile__icon sl-photo-tile__icon--earlier"
                aria-label={t('photos.moveEarlier', { number })}
                title={t('photos.moveEarlier', { number })}
                disabled={index === 0}
                onClick={() => onMove(index, index - 1)}
              >
                <Arrow />
              </button>
              <button
                type="button"
                className="sl-photo-tile__icon sl-photo-tile__icon--later"
                aria-label={t('photos.moveLater', { number })}
                title={t('photos.moveLater', { number })}
                disabled={index === count - 1}
                onClick={() => onMove(index, index + 1)}
              >
                <Arrow />
              </button>
              <button
                type="button"
                className="sl-photo-tile__icon"
                aria-label={t('photos.edit', { number })}
                title={t('photos.edit', { number })}
                disabled={!doc}
                onClick={openDrawer}
              >
                <Pencil />
              </button>
              <button
                type="button"
                className="sl-photo-tile__icon sl-photo-tile__icon--remove"
                aria-label={t('photos.remove', { number })}
                title={t('photos.remove', { number })}
                onClick={() => onRemove(index)}
              >
                <Cross />
              </button>
            </div>
          </div>
          <DocumentDrawer onSave={onEdited} />
        </div>
      )}
    </DraggableSortableItem>
  )
}

/** Points to the start of the line (left in English, right in Arabic and Kurdish via CSS). */
function Arrow() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
      <path
        d="M15 5l-7 7 7 7"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function Pencil() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
      <path
        d="M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function Cross() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
      <path
        d="M6 6l12 12M18 6L6 18"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  )
}

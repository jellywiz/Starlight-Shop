'use client'

import {
  DraggableSortable,
  DraggableSortableItem,
  FieldLabel,
  useConfig,
  useField,
} from '@payloadcms/ui'
import type { RelationshipFieldClientComponent } from 'payload'
import React, { useCallback, useEffect, useMemo, useState } from 'react'

import { adminThumb, type MediaLike, moveItem, relationIdOf } from '@/lib/admin-media'
import { normalizeForSearch } from '@/lib/catalog/normalize'
import { SECTION_PIECES_ON_HOME } from '@/lib/site/sections'

import { useAdminText } from './useAdminText'

type Piece = { id: number; title: string; thumb: string | null; published: boolean }

/**
 * The pieces of a section (src/collections/Sections.ts): the chosen ones as rows to arrange or
 * take out, and every product as a picture to tap in or out. Only the form's value changes;
 * the owner's Save stores it.
 */
export const SectionPieces: RelationshipFieldClientComponent = ({ field, path: givenPath }) => {
  const { t } = useAdminText()
  const { path, value, setValue } = useField<unknown[]>({
    potentiallyStalePath: givenPath ?? field.name,
  })
  const {
    config: {
      routes: { api },
      serverURL,
    },
  } = useConfig()
  const base = `${serverURL ?? ''}${api}/products`

  const [pieces, setPieces] = useState<Piece[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [choosing, setChoosing] = useState(false)
  const [search, setSearch] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    const get = async (query: Record<string, string>) => {
      const response = await fetch(
        `${base}?${new URLSearchParams({ limit: '0', pagination: 'false', ...query })}`,
        { credentials: 'include', signal: controller.signal },
      )
      if (!response.ok) {
        throw new Error(String(response.status))
      }
      return ((await response.json()) as { docs: Record<string, unknown>[] }).docs
    }
    Promise.all([
      // The latest saved name and photos, also of pieces not published yet…
      get({
        draft: 'true',
        depth: '1',
        sort: '-updatedAt',
        'select[adminTitle]': 'true',
        'select[photos]': 'true',
      }),
      // …and which pieces visitors can see, whatever changes are waiting on them.
      get({ depth: '0', 'where[_status][equals]': 'published', 'select[slug]': 'true' }),
    ])
      .then(([all, live]) => {
        const published = new Set(live.map((doc) => doc.id))
        setPieces(
          all.map((doc) => ({
            id: doc.id as number,
            title: (doc.adminTitle as string | null)?.trim() || t('products.untitled'),
            thumb:
              adminThumb((doc.photos as (MediaLike | null)[] | null | undefined)?.[0])?.src ?? null,
            published: published.has(doc.id),
          })),
        )
        setFailed(false)
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setFailed(true)
        }
      })
    return () => controller.abort()
  }, [base, attempt, t])

  const ids = useMemo(
    () => (Array.isArray(value) ? value.map(relationIdOf).filter((id) => id !== null) : []),
    [value],
  )
  const byId = useMemo(() => new Map((pieces ?? []).map((p) => [String(p.id), p])), [pieces])
  const chosen = useMemo(() => new Set(ids.map(String)), [ids])
  const words = normalizeForSearch(search).split(' ').filter(Boolean)
  const matches = (pieces ?? []).filter((p) => {
    const title = normalizeForSearch(p.title)
    return words.every((word) => title.includes(word))
  })

  const move = useCallback(
    (from: number, to: number) => setValue(moveItem(ids, from, to)),
    [ids, setValue],
  )
  const remove = (id: number | string) =>
    setValue(ids.filter((other) => String(other) !== String(id)))
  const toggle = (id: number) => (chosen.has(String(id)) ? remove(id) : setValue([...ids, id]))

  return (
    <div className="field-type sl-pieces" id={`field-${path}`}>
      <FieldLabel as="span" label={field.label} path={path} />

      {ids.length === 0 ? (
        <p className="sl-pieces__hint">{t('sections.pieces.none')}</p>
      ) : (
        <>
          <p className="sl-pieces__hint">
            {t('sections.pieces.hint', { count: SECTION_PIECES_ON_HOME })}
          </p>
          <DraggableSortable
            className="sl-reorder__list"
            ids={ids.map(String)}
            onDragEnd={({ moveFromIndex, moveToIndex }) => move(moveFromIndex, moveToIndex)}
          >
            {ids.map((id, index) => {
              const piece = byId.get(String(id))
              const name = piece?.title ?? (pieces || failed ? `#${id}` : t('photos.loading'))
              return (
                <DraggableSortableItem key={String(id)} id={String(id)}>
                  {(sortable) => (
                    <div
                      ref={sortable.setNodeRef}
                      className={`sl-reorder__row${sortable.isDragging ? ' sl-reorder__row--dragging' : ''}`}
                      style={{ transform: sortable.transform, transition: sortable.transition }}
                      data-piece-id={String(id)}
                    >
                      <div
                        className="sl-reorder__handle"
                        {...sortable.attributes}
                        {...sortable.listeners}
                        aria-label={t('reorder.dragLabel', { name })}
                      >
                        <span className="sl-reorder__number">{index + 1}</span>
                        <Thumb src={piece?.thumb ?? null} className="sl-pieces__row-photo" />
                        <span className="sl-pieces__row-text">
                          <span className="sl-pieces__row-name">{name}</span>
                          {piece && !piece.published ? (
                            <span className="sl-badge sl-badge--muted">
                              {t('sections.pieces.unpublished')}
                            </span>
                          ) : null}
                        </span>
                      </div>
                      <button
                        type="button"
                        className="sl-reorder__arrow"
                        aria-label={t('reorder.moveUp', { name })}
                        title={t('reorder.moveUp', { name })}
                        disabled={index === 0}
                        onClick={() => move(index, index - 1)}
                      >
                        <Icon d="M6 15l6-6 6 6" />
                      </button>
                      <button
                        type="button"
                        className="sl-reorder__arrow"
                        aria-label={t('reorder.moveDown', { name })}
                        title={t('reorder.moveDown', { name })}
                        disabled={index === ids.length - 1}
                        onClick={() => move(index, index + 1)}
                      >
                        <Icon d="M6 9l6 6 6-6" />
                      </button>
                      <button
                        type="button"
                        className="sl-reorder__arrow sl-pieces__remove"
                        aria-label={t('sections.pieces.remove', { name })}
                        title={t('sections.pieces.remove', { name })}
                        onClick={() => remove(id)}
                      >
                        <Icon d="M6 6l12 12M18 6L6 18" />
                      </button>
                    </div>
                  )}
                </DraggableSortableItem>
              )
            })}
          </DraggableSortable>
        </>
      )}

      <button
        type="button"
        className={`sl-reorder__open sl-pieces__toggle${choosing ? '' : ' sl-pieces__toggle--primary'}`}
        aria-expanded={choosing}
        onClick={() => setChoosing((open) => !open)}
      >
        <Icon d={choosing ? 'm5 12 5 5L20 7' : 'M12 5v14M5 12h14'} />
        {t(choosing ? 'sections.pieces.done' : 'sections.pieces.add')}
      </button>

      {failed ? (
        <p className="sl-pieces__hint" role="alert">
          {t('sections.pieces.loadFailed')}{' '}
          <button
            type="button"
            className="sl-translate__button"
            onClick={() => setAttempt((n) => n + 1)}
          >
            {t('sections.pieces.retry')}
          </button>
        </p>
      ) : null}

      {choosing && !failed ? (
        <div className="sl-pieces__picker" data-testid="piece-picker">
          {pieces === null ? (
            <p className="sl-pieces__hint">{t('sections.pieces.loading')}</p>
          ) : pieces.length === 0 ? (
            <p className="sl-pieces__hint">{t('sections.pieces.noProducts')}</p>
          ) : (
            <>
              <p className="sl-pieces__hint">{t('sections.pieces.tap')}</p>
              <input
                type="search"
                className="sl-pieces__search"
                value={search}
                placeholder={t('sections.pieces.search')}
                aria-label={t('sections.pieces.search')}
                onChange={(event) => setSearch(event.target.value)}
                onKeyDown={(event) => {
                  // Enter would save the whole form.
                  if (event.key === 'Enter') {
                    event.preventDefault()
                  }
                }}
              />
              {matches.length === 0 ? (
                <p className="sl-pieces__hint">{t('sections.pieces.noMatch')}</p>
              ) : (
                <div className="sl-pieces__grid">
                  {matches.map((piece) => {
                    const inside = chosen.has(String(piece.id))
                    return (
                      <button
                        key={piece.id}
                        type="button"
                        className="sl-pieces__tile"
                        aria-pressed={inside}
                        onClick={() => toggle(piece.id)}
                      >
                        <Thumb src={piece.thumb} className="sl-pieces__tile-photo" />
                        <span className="sl-pieces__tick" aria-hidden="true">
                          <Icon d={inside ? 'm5 12 5 5L20 7' : 'M12 5v14M5 12h14'} />
                        </span>
                        <span className="sl-pieces__tile-name">{piece.title}</span>
                        {piece.published ? null : (
                          <span className="sl-badge sl-badge--muted">
                            {t('sections.pieces.unpublished')}
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>
              )}
            </>
          )}
        </div>
      ) : null}
    </div>
  )
}

/** Decorative: the piece's name is always beside it. */
function Thumb({ src, className }: { src: string | null; className: string }) {
  return (
    <span className={className} aria-hidden="true">
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element -- admin thumbnail from storage
        <img src={src} alt="" loading="lazy" draggable={false} />
      ) : null}
    </span>
  )
}

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
      <path
        d={d}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

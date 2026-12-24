'use client'

import { DraggableSortable, DraggableSortableItem, toast, useConfig } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import React, { useCallback, useState } from 'react'

import { moveItem } from '@/lib/admin-media'
import type { OrderedCollection } from '@/lib/reorder'

import { useAdminText } from './useAdminText'

type Item = { id: number; title: string; active: boolean }

/**
 * "Change order" above the Categories, Cities, Happy customers and Sections lists (A11): the
 * whole list as large rows to drag (on an iPad: hold, then drag) or move with the arrows, saved in one go
 * (src/endpoints/reorder.ts). Replaces typing sort-order numbers.
 */
export function ReorderList({ collection }: { collection: OrderedCollection }) {
  const { t } = useAdminText()
  const router = useRouter()
  const {
    config: {
      routes: { api },
      serverURL,
    },
  } = useConfig()
  const base = `${serverURL ?? ''}${api}/${collection}`

  const [items, setItems] = useState<Item[] | null>(null)
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    const query = new URLSearchParams({
      depth: '0',
      limit: '0',
      pagination: 'false',
      sort: 'sortOrder,id',
      'select[adminTitle]': 'true',
      'select[isActive]': 'true',
    })
    const response = await fetch(`${base}?${query}`, { credentials: 'include' })
    if (!response.ok) {
      throw new Error(String(response.status))
    }
    const data = (await response.json()) as {
      docs: { id: number; adminTitle?: string | null; isActive?: boolean | null }[]
    }
    setItems(
      data.docs.map((d) => ({
        id: d.id,
        title: d.adminTitle?.trim() || `#${d.id}`,
        active: d.isActive === true,
      })),
    )
  }, [base])

  const start = async () => {
    setBusy(true)
    try {
      await load()
      setOpen(true)
    } catch {
      toast.error(t('reorder.loadFailed'))
    } finally {
      setBusy(false)
    }
  }

  const save = async () => {
    if (!items) {
      return
    }
    setBusy(true)
    try {
      const response = await fetch(`${base}/reorder`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: items.map((i) => i.id) }),
      })
      if (response.status === 409) {
        toast.error(t('reorder.changed'))
        await load().catch(() => setOpen(false))
        return
      }
      if (!response.ok) {
        toast.error(t('reorder.failed'))
        return
      }
      toast.success(t('reorder.saved'))
      setOpen(false)
      router.refresh()
    } catch {
      toast.error(t('reorder.failed'))
    } finally {
      setBusy(false)
    }
  }

  const move = (from: number, to: number) =>
    setItems((current) => (current ? moveItem(current, from, to) : current))

  if (!open || !items) {
    return (
      <div className="sl-reorder sl-reorder--closed">
        <button type="button" className="sl-reorder__open" onClick={start} disabled={busy}>
          <OrderIcon />
          {t('reorder.open')}
        </button>
      </div>
    )
  }

  return (
    <section className="sl-reorder" aria-labelledby="sl-reorder-title">
      <h2 id="sl-reorder-title" className="sl-reorder__title">
        {t('reorder.title')}
      </h2>
      <p className="sl-reorder__hint">{t('reorder.hint')}</p>
      <DraggableSortable
        className="sl-reorder__list"
        ids={items.map((i) => String(i.id))}
        onDragEnd={({ moveFromIndex, moveToIndex }) => move(moveFromIndex, moveToIndex)}
      >
        {items.map((item, index) => (
          <DraggableSortableItem key={item.id} id={String(item.id)}>
            {(sortable) => (
              <div
                ref={sortable.setNodeRef}
                className={`sl-reorder__row${sortable.isDragging ? ' sl-reorder__row--dragging' : ''}`}
                style={{ transform: sortable.transform, transition: sortable.transition }}
                data-id={item.id}
              >
                <div
                  className="sl-reorder__handle"
                  {...sortable.attributes}
                  {...sortable.listeners}
                  aria-label={t('reorder.dragLabel', { name: item.title })}
                >
                  <GripIcon />
                  <span className="sl-reorder__number">{index + 1}</span>
                  <span className="sl-reorder__name">{item.title}</span>
                  {item.active ? null : (
                    <span className="sl-badge sl-badge--muted">{t('common.hidden')}</span>
                  )}
                </div>
                <button
                  type="button"
                  className="sl-reorder__arrow"
                  aria-label={t('reorder.moveUp', { name: item.title })}
                  title={t('reorder.moveUp', { name: item.title })}
                  disabled={index === 0}
                  onClick={() => move(index, index - 1)}
                >
                  <ChevronIcon />
                </button>
                <button
                  type="button"
                  className="sl-reorder__arrow sl-reorder__arrow--down"
                  aria-label={t('reorder.moveDown', { name: item.title })}
                  title={t('reorder.moveDown', { name: item.title })}
                  disabled={index === items.length - 1}
                  onClick={() => move(index, index + 1)}
                >
                  <ChevronIcon />
                </button>
              </div>
            )}
          </DraggableSortableItem>
        ))}
      </DraggableSortable>
      <div className="sl-reorder__actions">
        <button
          type="button"
          className="sl-reorder__save"
          onClick={save}
          disabled={busy}
          aria-busy={busy || undefined}
        >
          {t('reorder.save')}
        </button>
        <button
          type="button"
          className="sl-reorder__cancel"
          onClick={() => setOpen(false)}
          disabled={busy}
        >
          {t('reorder.cancel')}
        </button>
      </div>
    </section>
  )
}

function OrderIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
      <path
        d="M7 4v16M3.5 16.5 7 20l3.5-3.5M17 20V4m-3.5 3.5L17 4l3.5 3.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function GripIcon() {
  return (
    <svg
      className="sl-reorder__grip"
      viewBox="0 0 24 24"
      width="20"
      height="20"
      aria-hidden="true"
      focusable="false"
    >
      {[6, 12, 18].map((y) =>
        [9, 15].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.6" fill="currentColor" />),
      )}
    </svg>
  )
}

function ChevronIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
      <path
        d="M6 15l6-6 6 6"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

'use client'

import { useField } from '@payloadcms/ui'
import React, { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from 'react'

import { type Adjustments, isUnchanged, NO_ADJUSTMENTS } from '@/lib/photo-adjust'
import { type PreparedPhoto, formatBytes, isPreparableImage, preparePhoto } from '@/lib/photo-prep'
import {
  getUploadProgress,
  installUploadProgress,
  subscribeUploadProgress,
} from '@/lib/upload-progress'

import { PhotoAdjust } from './PhotoAdjust'
import { useAdminText } from './useAdminText'

const IDLE_PROGRESS = { active: false, loaded: 0, total: 0 }
const idleProgress = () => IDLE_PROGRESS

type Outcome =
  | { source: File; kind: 'preparing'; progress: number }
  | { source: File; kind: 'ready'; result: PreparedPhoto }
  | { source: File; kind: 'unchanged' }
  | { source: File; kind: 'failed'; message: string }

/**
 * Shown under the file picker of the Photos form (and inside the product form's upload
 * drawer): a preview of the chosen photo, what it is reduced to before it is sent, and a
 * progress bar while it uploads. Reduction happens in the browser (src/lib/photo-prep.ts);
 * the server validates the result as it always did. "Adjust photo" opens the editor
 * (src/components/admin/PhotoAdjust.tsx); it always starts from the photo as chosen.
 */
export function PhotoPrep() {
  const { t } = useAdminText()
  const { value, setValue } = useField<File | null>({ path: 'file' })
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  // Mirror of `outcome` for the effect below, which must not re-run on every update.
  const latest = useRef<Outcome | null>(null)
  // The preview shows the photo as chosen; its URL lives until the next photo or unmount.
  const preview = useRef<string | null>(null)
  const upload = useSyncExternalStore(subscribeUploadProgress, getUploadProgress, idleProgress)
  // The form hands out a new setter on every render (notably inside the upload drawer);
  // an effect event keeps the preparation effect from restarting because of it.
  const replaceFile = useEffectEvent((next: File) => setValue(next))
  // The photo as she chose it and the adjustments on it: editing again starts from here,
  // never from an already adjusted copy.
  const [origin, setOrigin] = useState<{ file: File; adjustments: Adjustments } | null>(null)
  // Mirror for the preparation effect, which must not re-run when it changes.
  const originRef = useRef<{ file: File; adjustments: Adjustments } | null>(null)
  const keepOrigin = (next: { file: File; adjustments: Adjustments }) => {
    originRef.current = next
    setOrigin(next)
  }
  // Adjusted copies this form put in place of the chosen photo.
  const adjusted = useRef<WeakSet<File>>(new WeakSet())
  const [editing, setEditing] = useState(false)

  useEffect(() => {
    installUploadProgress()
    return () => {
      if (preview.current) {
        URL.revokeObjectURL(preview.current)
        preview.current = null
      }
    }
  }, [])

  const file = value instanceof File ? value : null

  useEffect(() => {
    if (!file) {
      return
    }
    const done = latest.current
    // Already handled: the chosen photo, or the reduced copy that replaced it. (A run that
    // was interrupted — React re-running effects in development — starts again.)
    if (
      done &&
      done.kind !== 'preparing' &&
      (done.source === file || (done.kind === 'ready' && done.result.file === file))
    ) {
      return
    }
    // A newly chosen photo becomes the one every adjustment starts from.
    const fresh =
      !adjusted.current.has(file) && originRef.current?.file !== file
        ? { file, adjustments: NO_ADJUSTMENTS }
        : null
    if (fresh) {
      originRef.current = fresh
    }
    if (preview.current) {
      URL.revokeObjectURL(preview.current)
    }
    const url = URL.createObjectURL(file)
    preview.current = url
    let cancelled = false
    const finish = (next: Outcome) => {
      if (!cancelled) {
        latest.current = next
        setPreviewUrl(url)
        setOutcome(next)
        if (fresh) {
          setOrigin(fresh)
        }
      }
    }
    if (!isPreparableImage(file)) {
      finish({ source: file, kind: 'unchanged' })
    } else {
      preparePhoto(file, {
        onProgress: (progress) => finish({ source: file, kind: 'preparing', progress }),
      })
        .then((result) => {
          if (cancelled) {
            return
          }
          if (result.changed) {
            finish({ source: file, kind: 'ready', result })
            // The reduced copy replaces the chosen file in the form; it is what gets sent.
            replaceFile(result.file)
          } else {
            finish({ source: file, kind: 'unchanged' })
          }
        })
        .catch((error: unknown) => {
          // The original goes up as chosen; the server will say what is wrong with it.
          finish({
            source: file,
            kind: 'failed',
            // Reasons from src/lib/photo-prep.ts are technical; the owner sees a plain one.
            message: error instanceof Error ? error.message : '',
          })
        })
    }
    return () => {
      cancelled = true
    }
  }, [file])

  if (!file || !outcome) {
    return null
  }

  const uploadFraction = upload.total > 0 ? upload.loaded / upload.total : null
  const preparing = outcome.kind === 'preparing'
  const chosen = origin
  const wasAdjusted = Boolean(chosen && !isUnchanged(chosen.adjustments))
  const canAdjust =
    Boolean(chosen && isPreparableImage(chosen.file)) && !upload.active && !preparing

  const applyAdjusted = (next: File, adjustments: Adjustments) => {
    if (!chosen) {
      return
    }
    setEditing(false)
    if (isUnchanged(adjustments)) {
      // Back to the photo as chosen.
      keepOrigin({ file: chosen.file, adjustments })
      setValue(chosen.file)
      return
    }
    adjusted.current.add(next)
    keepOrigin({ file: chosen.file, adjustments })
    setValue(next)
  }

  return (
    <>
      <div
        className={`sl-photo-prep${outcome.kind === 'failed' ? ' sl-photo-prep--warning' : ''}`}
        role="status"
        aria-live="polite"
      >
        {previewUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="sl-photo-prep__preview" src={previewUrl} alt="" />
        ) : (
          <span className="sl-photo-prep__preview" />
        )}
        <div>
          {upload.active ? (
            <>
              <p className="sl-photo-prep__title">
                {t('photo.uploading')}
                {uploadFraction !== null ? ` ${Math.round(uploadFraction * 100)}%` : '…'}
              </p>
              <p className="sl-photo-prep__detail">
                {uploadFraction !== null
                  ? t('photo.uploadProgress', {
                      loaded: formatBytes(upload.loaded),
                      total: formatBytes(upload.total),
                    })
                  : t('photo.sending')}
              </p>
              <div className="sl-photo-prep__bar">
                <div
                  className={`sl-photo-prep__bar-fill${uploadFraction === null ? ' sl-photo-prep__bar-fill--busy' : ''}`}
                  style={{ width: `${Math.round((uploadFraction ?? 0) * 100)}%` }}
                />
              </div>
            </>
          ) : preparing ? (
            <>
              <p className="sl-photo-prep__title">{t('photo.preparing')}</p>
              <p className="sl-photo-prep__detail">
                {t('photo.reducing', { size: formatBytes(outcome.source.size) })}
              </p>
              <div className="sl-photo-prep__bar">
                <div
                  className="sl-photo-prep__bar-fill"
                  style={{ width: `${Math.round(outcome.progress * 100)}%` }}
                />
              </div>
            </>
          ) : outcome.kind === 'ready' ? (
            <>
              <p className="sl-photo-prep__title">
                {t('photo.ready', { size: formatBytes(outcome.result.file.size) })}
              </p>
              <p className="sl-photo-prep__detail">
                {t('photo.reduced', {
                  fromWidth: outcome.result.original.width,
                  fromHeight: outcome.result.original.height,
                  fromSize: formatBytes(outcome.result.original.bytes),
                  width: outcome.result.width,
                  height: outcome.result.height,
                })}
              </p>
            </>
          ) : outcome.kind === 'unchanged' ? (
            <>
              <p className="sl-photo-prep__title">
                {t('photo.ready', { size: formatBytes(file.size) })}
              </p>
              <p className="sl-photo-prep__detail">{t('photo.goodSize')}</p>
            </>
          ) : (
            <>
              <p className="sl-photo-prep__title">{t('photo.failedTitle')}</p>
              <p className="sl-photo-prep__detail">
                {t('photo.failed', { reason: t('photo.failedReason') })}
              </p>
            </>
          )}
          {canAdjust && !editing ? (
            <div className="sl-photo-prep__adjust">
              {wasAdjusted ? (
                <span className="sl-photo-prep__edited">{t('adjust.edited')}</span>
              ) : null}
              <button
                type="button"
                className="sl-translate__button"
                onClick={() => setEditing(true)}
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" className="sl-translate__icon">
                  <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
                  <circle cx="16" cy="7" r="2" />
                  <circle cx="10" cy="17" r="2" />
                </svg>
                {wasAdjusted ? t('adjust.again') : t('adjust.open')}
              </button>
            </div>
          ) : null}
        </div>
      </div>
      {editing && chosen ? (
        <PhotoAdjust
          source={chosen.file}
          initial={chosen.adjustments}
          onApply={applyAdjusted}
          onCancel={() => setEditing(false)}
        />
      ) : null}
    </>
  )
}

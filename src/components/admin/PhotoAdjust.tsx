'use client'

import React, { useEffect, useRef, useState } from 'react'

import {
  type Adjustments,
  type CropShape,
  adjustedFile,
  isUnchanged,
  measureLevels,
  NO_ADJUSTMENTS,
  nudge,
  render,
  STEP,
  STRAIGHTEN_LIMIT,
} from '@/lib/photo-adjust'
import { PREPARED_MAX_SIDE } from '@/lib/upload-limits'

import { useAdminText } from './useAdminText'

/** Longest side of the on-screen preview: sharp on an iPad, fast to redraw. */
const PREVIEW_SIDE = 900

type Slider = 'brightness' | 'contrast' | 'saturation' | 'warmth'
const SLIDERS: Slider[] = ['brightness', 'contrast', 'saturation', 'warmth']
const CROPS: CropShape[] = ['original', 'square', 'portrait']

async function decode(file: File): Promise<ImageBitmap | HTMLImageElement> {
  if (typeof createImageBitmap === 'function') {
    try {
      return await createImageBitmap(file, { imageOrientation: 'from-image' })
    } catch {
      // The <img> route below.
    }
  }
  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve()
      image.onerror = () => reject(new Error('decode'))
      image.src = url
    })
    return image
  } finally {
    URL.revokeObjectURL(url)
  }
}

/**
 * "Adjust photo" before upload (docs/decisions.md "Adjust photo"): quick buttons
 * (Auto-improve, Brighter, Warmer for gold, Cooler for silver, More colour, Turn, Square,
 * 4:5), sliders for fine control, and a hold-to-compare. Everything runs on her device;
 * "Use this photo" puts the adjusted copy in the form instead of the original, and
 * opening it again starts from the original with the same settings.
 */
export function PhotoAdjust({
  source,
  initial,
  onApply,
  onCancel,
}: {
  source: File
  initial: Adjustments
  onApply: (file: File, adjustments: Adjustments) => void
  onCancel: () => void
}) {
  const { t } = useAdminText()
  const [adjustments, setAdjustments] = useState<Adjustments>(initial)
  const [state, setState] = useState<'loading' | 'ready' | 'saving' | 'failed'>('loading')
  const [comparing, setComparing] = useState(false)
  // Auto-improve's levels, measured once when the photo opens.
  const [autoLevels, setAutoLevels] = useState<[number, number] | null>(null)
  const full = useRef<ImageBitmap | HTMLImageElement | null>(null)
  const base = useRef<HTMLCanvasElement | null>(null)
  const screen = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    let cancelled = false
    decode(source)
      .then((image) => {
        if (cancelled) {
          return
        }
        full.current = image
        base.current = render(image, NO_ADJUSTMENTS, PREVIEW_SIDE)
        setAutoLevels(measureLevels(base.current))
        setState('ready')
      })
      .catch(() => !cancelled && setState('failed'))
    return () => {
      cancelled = true
      const image = full.current
      if (image && 'close' in image) {
        image.close()
      }
    }
  }, [source])

  // Redraw on every change (one frame later, so dragging a slider stays smooth).
  useEffect(() => {
    if (state === 'loading' || state === 'failed' || !base.current || !screen.current) {
      return
    }
    const frame = requestAnimationFrame(() => {
      const target = screen.current
      if (!target || !base.current) {
        return
      }
      const shown = comparing ? base.current : render(base.current, adjustments, PREVIEW_SIDE)
      target.width = shown.width
      target.height = shown.height
      target.getContext('2d')?.drawImage(shown, 0, 0)
    })
    return () => cancelAnimationFrame(frame)
  }, [adjustments, comparing, state])

  const update = (next: Adjustments) => setAdjustments(next)
  const busy = state !== 'ready'

  const apply = async () => {
    if (!full.current) {
      return
    }
    setState('saving')
    try {
      const file = await adjustedFile(full.current, source, adjustments, PREPARED_MAX_SIDE)
      onApply(file, adjustments)
    } catch {
      setState('failed')
    }
  }

  const quick: { key: string; label: string; run: () => void; active?: boolean }[] = [
    {
      key: 'auto',
      label: t('adjust.auto'),
      active: adjustments.levels !== null,
      run: () => {
        if (adjustments.levels) {
          update({ ...adjustments, levels: null })
          return
        }
        const levels = autoLevels
        // A full-range photo still gets a touch of punch and colour.
        update({
          ...adjustments,
          levels,
          contrast: levels ? adjustments.contrast : Math.max(adjustments.contrast, 0.1),
          saturation: Math.max(adjustments.saturation, 0.1),
        })
      },
    },
    {
      key: 'brighter',
      label: t('adjust.brighter'),
      run: () => update(nudge(adjustments, 'brightness', STEP)),
    },
    {
      key: 'darker',
      label: t('adjust.darker'),
      run: () => update(nudge(adjustments, 'brightness', -STEP)),
    },
    {
      key: 'warmer',
      label: t('adjust.warmer'),
      run: () => update(nudge(adjustments, 'warmth', STEP)),
    },
    {
      key: 'cooler',
      label: t('adjust.cooler'),
      run: () => update(nudge(adjustments, 'warmth', -STEP)),
    },
    {
      key: 'colour',
      label: t('adjust.moreColour'),
      run: () => update(nudge(adjustments, 'saturation', STEP)),
    },
    {
      key: 'turn',
      label: t('adjust.turn'),
      run: () => update({ ...adjustments, quarterTurns: (adjustments.quarterTurns + 1) % 4 }),
    },
  ]

  return (
    <div className="sl-adjust" data-testid="photo-adjust">
      <div className="sl-adjust__stage">
        {state === 'loading' ? <p className="sl-adjust__note">{t('adjust.loading')}</p> : null}
        {state === 'failed' ? <p className="sl-adjust__note">{t('adjust.failed')}</p> : null}
        <canvas
          ref={screen}
          className="sl-adjust__canvas"
          aria-label={t('adjust.preview')}
          role="img"
          hidden={state === 'loading' || state === 'failed'}
        />
        <button
          type="button"
          className="sl-adjust__compare"
          disabled={busy || isUnchanged(adjustments)}
          // Hold to see the original (touch, mouse and keyboard).
          onPointerDown={() => setComparing(true)}
          onPointerUp={() => setComparing(false)}
          onPointerLeave={() => setComparing(false)}
          onPointerCancel={() => setComparing(false)}
          onKeyDown={(event) => (event.key === ' ' || event.key === 'Enter') && setComparing(true)}
          onKeyUp={() => setComparing(false)}
          onContextMenu={(event) => event.preventDefault()}
        >
          {comparing ? t('adjust.showingOriginal') : t('adjust.compare')}
        </button>
      </div>

      <div className="sl-adjust__quick" role="group" aria-label={t('adjust.quick')}>
        {quick.map((item) => (
          <button
            key={item.key}
            type="button"
            className={`sl-adjust__chip${item.active ? ' sl-adjust__chip--on' : ''}`}
            aria-pressed={item.active === undefined ? undefined : item.active}
            disabled={busy}
            onClick={item.run}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="sl-adjust__crops" role="radiogroup" aria-label={t('adjust.shape')}>
        {CROPS.map((crop) => (
          <button
            key={crop}
            type="button"
            role="radio"
            aria-checked={adjustments.crop === crop}
            className={`sl-adjust__chip${adjustments.crop === crop ? ' sl-adjust__chip--on' : ''}`}
            disabled={busy}
            onClick={() => update({ ...adjustments, crop })}
          >
            {t(`adjust.crop.${crop}`)}
          </button>
        ))}
      </div>

      <div className="sl-adjust__sliders">
        {SLIDERS.map((key) => (
          <label key={key} className="sl-adjust__slider">
            <span>{t(`adjust.${key}`)}</span>
            <input
              type="range"
              min={-100}
              max={100}
              step={1}
              value={Math.round(adjustments[key] * 100)}
              disabled={busy}
              onChange={(event) =>
                update({ ...adjustments, [key]: Number(event.target.value) / 100 })
              }
            />
          </label>
        ))}
        <label className="sl-adjust__slider">
          <span>{t('adjust.straighten')}</span>
          <input
            type="range"
            min={-STRAIGHTEN_LIMIT}
            max={STRAIGHTEN_LIMIT}
            step={0.5}
            value={adjustments.straighten}
            disabled={busy}
            onChange={(event) => update({ ...adjustments, straighten: Number(event.target.value) })}
          />
        </label>
      </div>

      <div className="sl-adjust__actions">
        <button
          type="button"
          className="sl-adjust__primary"
          disabled={busy}
          onClick={() => void apply()}
        >
          {state === 'saving' ? t('adjust.saving') : t('adjust.use')}
        </button>
        <button
          type="button"
          className="sl-adjust__secondary"
          disabled={state === 'saving' || isUnchanged(adjustments)}
          onClick={() => update(NO_ADJUSTMENTS)}
        >
          {t('adjust.reset')}
        </button>
        <button
          type="button"
          className="sl-adjust__secondary"
          disabled={state === 'saving'}
          onClick={onCancel}
        >
          {t('adjust.cancel')}
        </button>
      </div>
    </div>
  )
}

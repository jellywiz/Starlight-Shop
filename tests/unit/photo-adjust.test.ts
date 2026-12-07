import { describe, expect, it } from 'vitest'

import {
  adjustPixels,
  autoLevels,
  geometry,
  isUnchanged,
  NO_ADJUSTMENTS,
  nudge,
} from '@/lib/photo-adjust'

const pixel = (r: number, g: number, b: number) => new Uint8ClampedArray([r, g, b, 255])

describe('photo adjustments (Adjust photo, before upload)', () => {
  it('leaves the photo alone with no adjustments', () => {
    const data = pixel(10, 120, 240)
    adjustPixels(data, NO_ADJUSTMENTS)
    expect([...data]).toEqual([10, 120, 240, 255])
    expect(isUnchanged(NO_ADJUSTMENTS)).toBe(true)
  })

  it('brighter lifts, warmer adds gold and takes blue, alpha stays', () => {
    const bright = pixel(100, 100, 100)
    adjustPixels(bright, { ...NO_ADJUSTMENTS, brightness: 0.4 })
    expect(bright[0]).toBe(120)
    const warm = pixel(100, 100, 100)
    adjustPixels(warm, { ...NO_ADJUSTMENTS, warmth: 1 })
    expect(warm[0]).toBeGreaterThan(100)
    expect(warm[2]).toBeLessThan(100)
    expect(warm[3]).toBe(255)
  })

  it('no colour turns the photo grey', () => {
    const data = pixel(200, 50, 50)
    adjustPixels(data, { ...NO_ADJUSTMENTS, saturation: -1 })
    expect(data[0]).toBe(data[1])
    expect(data[1]).toBe(data[2])
  })

  it('auto-improve stretches a dull photo to the full range', () => {
    // Greyish photo: everything between 60 and 180.
    const data = new Uint8ClampedArray(4 * 400)
    for (let i = 0; i < 400; i += 1) {
      const v = 60 + Math.round((i / 399) * 120)
      data.set([v, v, v, 255], i * 4)
    }
    const levels = autoLevels(data)
    expect(levels).not.toBeNull()
    const [low, high] = levels!
    expect(low).toBeGreaterThanOrEqual(60)
    expect(high).toBeLessThanOrEqual(180)
    const dark = pixel(low, low, low)
    adjustPixels(dark, { ...NO_ADJUSTMENTS, levels })
    expect(dark[0]).toBe(0)
  })

  it('auto-improve keeps gold gold: only the lightness moves, not the colour', () => {
    // A dull grey photo with a darker gold ring, like a phone photo indoors.
    const data = new Uint8ClampedArray(4 * 1000)
    for (let i = 0; i < 1000; i += 1) {
      const v = i < 800 ? 70 + (i % 60) : 0
      data.set(i < 800 ? [v, v, v, 255] : [130, 100, 30, 255], i * 4)
    }
    const levels = autoLevels(data)!
    const gold = pixel(130, 100, 30)
    adjustPixels(gold, { ...NO_ADJUSTMENTS, levels })
    // Same differences between the channels (hue and colourfulness kept)…
    expect(gold[0] - gold[1]).toBe(30)
    expect(gold[1] - gold[2]).toBe(70)
    // …and never more than about a 2× stretch.
    expect(levels[1] - levels[0]).toBeGreaterThanOrEqual(120)
  })

  it('auto-improve leaves a photo that already uses the full range', () => {
    const data = new Uint8ClampedArray(4 * 256)
    for (let v = 0; v < 256; v += 1) data.set([v, v, v, 255], v * 4)
    expect(autoLevels(data)).toBeNull()
  })

  it('quick buttons step and stop at the end of the slider', () => {
    let a = NO_ADJUSTMENTS
    for (let i = 0; i < 10; i += 1) a = nudge(a, 'warmth', 0.15)
    expect(a.warmth).toBe(1)
    expect(nudge(a, 'warmth', -0.15).warmth).toBe(0.85)
  })

  it('turning swaps the sides; square and 4:5 crops keep the centre', () => {
    expect(geometry(4000, 3000, { ...NO_ADJUSTMENTS, quarterTurns: 1 })).toMatchObject({
      turnedWidth: 3000,
      turnedHeight: 4000,
      cropWidth: 3000,
      cropHeight: 4000,
    })
    expect(geometry(4000, 3000, { ...NO_ADJUSTMENTS, crop: 'square' })).toMatchObject({
      cropWidth: 3000,
      cropHeight: 3000,
    })
    expect(geometry(4000, 3000, { ...NO_ADJUSTMENTS, crop: 'portrait' })).toMatchObject({
      cropWidth: 2400,
      cropHeight: 3000,
    })
  })

  it('straightening cuts the edges so no empty corners show', () => {
    const g = geometry(1000, 1000, { ...NO_ADJUSTMENTS, straighten: 5 })
    // A square tilted 5° fits a square of 1000 / (cos 5° + sin 5°) ≈ 923 inside it.
    expect(g.cropWidth).toBe(923)
    expect(g.cropHeight).toBe(923)
    // The corners of the kept square, turned by 5°, stay inside the photo.
    const a = (5 * Math.PI) / 180
    const half = g.cropWidth / 2
    expect(half * Math.cos(a) + half * Math.sin(a)).toBeLessThanOrEqual(500)
    // Beyond the limit is treated as the limit.
    expect(geometry(1000, 1000, { ...NO_ADJUSTMENTS, straighten: 40 })).toEqual(
      geometry(1000, 1000, { ...NO_ADJUSTMENTS, straighten: 10 }),
    )
  })
})

/**
 * Simple photo adjustments in the browser, before upload (the admin's "Adjust photo",
 * src/components/admin/PhotoAdjust.tsx). Free and private: nothing leaves the device until
 * she taps "Use this photo" and saves. The pure parts (pixel maths, geometry) are here so
 * they can be tested; the canvas work is at the bottom.
 */

export type CropShape = 'original' | 'square' | 'portrait'

export type Adjustments = {
  /** -1…1: darker / brighter. */
  brightness: number
  /** -1…1: flatter / punchier. */
  contrast: number
  /** -1…1: greyer / more colourful. */
  saturation: number
  /** -1…1: cooler (blue) / warmer (golden). */
  warmth: number
  /** Quarter turns clockwise, 0…3. */
  quarterTurns: number
  /** Small tilt fix in degrees, -10…10 (the edges are cropped so no corners show). */
  straighten: number
  crop: CropShape
  /** Auto-improve: the darkest and brightest useful levels, stretched to full range. */
  levels: [number, number] | null
}

export const NO_ADJUSTMENTS: Adjustments = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
  warmth: 0,
  quarterTurns: 0,
  straighten: 0,
  crop: 'original',
  levels: null,
}

export const STRAIGHTEN_LIMIT = 10

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

/** Small steps for the quick buttons (each tap adds one step, up to the slider's end). */
export const STEP = 0.15

export function nudge(
  adjustments: Adjustments,
  key: 'brightness' | 'contrast' | 'saturation' | 'warmth',
  step: number,
): Adjustments {
  return { ...adjustments, [key]: round2(clamp(adjustments[key] + step, -1, 1)) }
}

const round2 = (value: number) => Math.round(value * 100) / 100

export function isUnchanged(adjustments: Adjustments): boolean {
  return (
    adjustments.brightness === 0 &&
    adjustments.contrast === 0 &&
    adjustments.saturation === 0 &&
    adjustments.warmth === 0 &&
    adjustments.quarterTurns % 4 === 0 &&
    adjustments.straighten === 0 &&
    adjustments.crop === 'original' &&
    adjustments.levels === null
  )
}

/**
 * Auto-improve: the luminance below which 0.5% of the pixels fall and above which 0.5%
 * rise. Stretching that range to 0…255 lifts a dull, greyish phone photo without clipping
 * the shine on metal. Null when the photo already uses the full range.
 */
export function autoLevels(data: Uint8ClampedArray, cut = 0.005): [number, number] | null {
  const histogram = new Uint32Array(256)
  let count = 0
  // Every 4th pixel is plenty for a histogram and keeps big photos fast.
  for (let i = 0; i < data.length; i += 16) {
    const lum = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2])
    histogram[lum] += 1
    count += 1
  }
  if (count === 0) {
    return null
  }
  const limit = count * cut
  let low = 0
  for (let seen = 0; low < 255 && seen + histogram[low] <= limit; low += 1) {
    seen += histogram[low]
  }
  let high = 255
  for (let seen = 0; high > 0 && seen + histogram[high] <= limit; high -= 1) {
    seen += histogram[high]
  }
  // Already full range, or too narrow to stretch safely (a plain colour).
  if (high - low < 32 || (low <= 4 && high >= 251)) {
    return null
  }
  // Never stretch more than about 2× (a very flat photo would otherwise turn harsh):
  // widen a narrow range around its middle.
  if (high - low < MIN_LEVEL_SPAN) {
    const middle = (low + high) / 2
    low = Math.max(0, Math.round(middle - MIN_LEVEL_SPAN / 2))
    high = Math.min(255, low + MIN_LEVEL_SPAN)
  }
  return [low, high]
}

/** Auto-improve's widest stretch: 255 / 120 ≈ 2.1×. */
const MIN_LEVEL_SPAN = 120

/**
 * Applies the colour adjustments to RGBA pixels in place (alpha untouched).
 * Auto-improve's levels move each pixel's lightness only (the same amount on red, green
 * and blue), so gold stays gold: stretching the channels one by one turned a dull gold
 * ring red in testing.
 */
export function adjustPixels(data: Uint8ClampedArray, adjustments: Adjustments): void {
  const { brightness, contrast, saturation, warmth, levels } = adjustments
  if (brightness === 0 && contrast === 0 && saturation === 0 && warmth === 0 && !levels) {
    return
  }
  // Lightness after the levels stretch, by lightness before.
  const lift = new Float32Array(256)
  const [low, high] = levels ?? [0, 255]
  const span = Math.max(1, high - low)
  for (let v = 0; v < 256; v += 1) {
    lift[v] = levels ? ((v - low) * 255) / span - v : 0
  }
  // A lookup table per channel for brightness, contrast and warmth; saturation mixes
  // channels, so it is done per pixel afterwards.
  const bright = 1 + brightness * 0.5
  const punch = 1 + contrast * 0.6
  const tables = [0, 1, 2].map((channel) => {
    const table = new Float32Array(512)
    const shift = channel === 0 ? warmth * 18 : channel === 2 ? -warmth * 18 : warmth * 4
    // Index = value + 128, so values pushed below 0 or above 255 by the levels still map.
    for (let i = 0; i < 512; i += 1) {
      let x = i - 128
      x *= bright
      x = (x - 128) * punch + 128
      table[i] = x + shift
    }
    return table
  })
  const at = (table: Float32Array, value: number) =>
    table[Math.min(511, Math.max(0, Math.round(value) + 128))]
  const colour = 1 + saturation
  for (let i = 0; i < data.length; i += 4) {
    const shift = levels
      ? lift[Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2])]
      : 0
    let r = at(tables[0], data[i] + shift)
    let g = at(tables[1], data[i + 1] + shift)
    let b = at(tables[2], data[i + 2] + shift)
    if (saturation !== 0) {
      const lum = 0.299 * r + 0.587 * g + 0.114 * b
      r = lum + (r - lum) * colour
      g = lum + (g - lum) * colour
      b = lum + (b - lum) * colour
    }
    data[i] = r
    data[i + 1] = g
    data[i + 2] = b
  }
}

export type Geometry = {
  /** Size after the quarter turns (before the tilt and crop). */
  turnedWidth: number
  turnedHeight: number
  /** The kept area, centred on the turned photo, in its pixels. */
  cropWidth: number
  cropHeight: number
}

/**
 * Where the photo is cut after turning and straightening: tilting a photo shows empty
 * corners, so it is cut to the largest centred rectangle with the photo's shape that has
 * none; then to a square or 4:5 (Instagram portrait) when asked.
 */
export function geometry(width: number, height: number, adjustments: Adjustments): Geometry {
  const turned = ((adjustments.quarterTurns % 4) + 4) % 4
  const turnedWidth = turned % 2 === 1 ? height : width
  const turnedHeight = turned % 2 === 1 ? width : height
  const angle =
    (Math.abs(clamp(adjustments.straighten, -STRAIGHTEN_LIMIT, STRAIGHTEN_LIMIT)) * Math.PI) / 180
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const fit = Math.min(
    turnedWidth / (turnedWidth * cos + turnedHeight * sin),
    turnedHeight / (turnedWidth * sin + turnedHeight * cos),
  )
  let cropWidth = turnedWidth * fit
  let cropHeight = turnedHeight * fit
  const ratio = adjustments.crop === 'square' ? 1 : adjustments.crop === 'portrait' ? 4 / 5 : null
  if (ratio !== null) {
    if (cropWidth / cropHeight > ratio) {
      cropWidth = cropHeight * ratio
    } else {
      cropHeight = cropWidth / ratio
    }
  }
  return {
    turnedWidth,
    turnedHeight,
    cropWidth: Math.max(1, Math.floor(cropWidth)),
    cropHeight: Math.max(1, Math.floor(cropHeight)),
  }
}

// ----- Canvas (browser only) -----

export type Drawable = ImageBitmap | HTMLImageElement | HTMLCanvasElement

const sizeOf = (source: Drawable) =>
  'naturalWidth' in source
    ? { width: source.naturalWidth, height: source.naturalHeight }
    : { width: source.width, height: source.height }

/**
 * Draws `source` with the adjustments onto a new canvas whose longest side is at most
 * `maxSide` (the preview uses a small one; the saved photo the upload limit).
 */
export function render(
  source: Drawable,
  adjustments: Adjustments,
  maxSide: number,
): HTMLCanvasElement {
  const { width, height } = sizeOf(source)
  const shape = geometry(width, height, adjustments)
  const scale = Math.min(1, maxSide / Math.max(shape.cropWidth, shape.cropHeight))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(shape.cropWidth * scale))
  canvas.height = Math.max(1, Math.round(shape.cropHeight * scale))
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) {
    throw new Error('Canvas is not available')
  }
  context.imageSmoothingQuality = 'high'
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  // From the canvas centre: scale, straighten, turn, then draw the photo centred.
  context.translate(canvas.width / 2, canvas.height / 2)
  context.scale(scale, scale)
  context.rotate(
    ((((adjustments.quarterTurns % 4) + 4) % 4) * Math.PI) / 2 +
      (clamp(adjustments.straighten, -STRAIGHTEN_LIMIT, STRAIGHTEN_LIMIT) * Math.PI) / 180,
  )
  context.drawImage(source, -width / 2, -height / 2, width, height)
  context.setTransform(1, 0, 0, 1, 0, 0)
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height)
  adjustPixels(pixels.data, adjustments)
  context.putImageData(pixels, 0, 0)
  return canvas
}

/** The darkest and brightest useful levels of a (small) preview. */
export function measureLevels(source: Drawable): [number, number] | null {
  const canvas = render(source, NO_ADJUSTMENTS, 400)
  const context = canvas.getContext('2d', { willReadFrequently: true })
  return context ? autoLevels(context.getImageData(0, 0, canvas.width, canvas.height).data) : null
}

/** The adjusted photo as a file for upload (JPEG; PNG stays PNG for transparency). */
export async function adjustedFile(
  source: Drawable,
  original: File,
  adjustments: Adjustments,
  maxSide: number,
): Promise<File> {
  const canvas = render(source, adjustments, maxSide)
  const type = original.type === 'image/png' ? 'image/png' : 'image/jpeg'
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.9))
  if (!blob) {
    throw new Error('The adjusted photo could not be encoded')
  }
  const base = original.name.replace(/\.[a-z0-9]+$/i, '') || 'photo'
  return new File([blob], `${base}-edited.${type === 'image/png' ? 'png' : 'jpg'}`, {
    type,
    lastModified: Date.now(),
  })
}

/**
 * Picking a thumbnail for the admin (photo grids, list cells). Works on a media document as
 * the admin receives it (depth 0): the original `url` plus the generated `sizes`.
 */
type SizeEntry = { url?: string | null; width?: number | null; height?: number | null }

export type MediaLike = {
  id?: number | string
  url?: string | null
  filename?: string | null
  altText?: string | null
  width?: number | null
  height?: number | null
  sizes?: Record<string, SizeEntry | null | undefined> | null
}

export type AdminThumb = { src: string; width: number | null; height: number | null }

/** Smallest generated copy first; the original when none was made (a small photo). */
const PREFERRED = ['w320', 'w640', 'w1280'] as const

export function adminThumb(media: MediaLike | null | undefined): AdminThumb | null {
  if (!media) {
    return null
  }
  for (const name of PREFERRED) {
    const size = media.sizes?.[name]
    if (size?.url) {
      return { src: size.url, width: size.width ?? null, height: size.height ?? null }
    }
  }
  return media.url
    ? { src: media.url, width: media.width ?? null, height: media.height ?? null }
    : null
}

/** The id of a relationship value as the admin holds it: a bare id or a populated document. */
export function relationIdOf(value: unknown): number | string | null {
  if (typeof value === 'number' || typeof value === 'string') {
    return value
  }
  if (value && typeof value === 'object' && 'id' in value) {
    const id = (value as { id: unknown }).id
    return typeof id === 'number' || typeof id === 'string' ? id : null
  }
  return null
}

/** Moves one item of a list (photo order); returns a new array. */
export function moveItem<T>(list: readonly T[], from: number, to: number): T[] {
  const next = [...list]
  if (from < 0 || from >= next.length || to < 0 || to >= next.length || from === to) {
    return next
  }
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item)
  return next
}

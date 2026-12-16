'use client'

/**
 * Pieces the visitor has opened in this browser tab (sessionStorage only: no cookie,
 * no account, cleared when the tab closes). Only product slugs are stored, most recent
 * first; up to 5 are kept so excluding the current product leaves up to 4 to show.
 */
export const RECENTLY_VIEWED_STORAGE_KEY = 'sl-recent'
const CHANGE_EVENT = 'sl-recent-change'
export const MAX_RECENTLY_VIEWED = 5
export const DISPLAY_RECENTLY_VIEWED = 4
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

const EMPTY: readonly string[] = Object.freeze([])
let cachedRaw: string | null = null
let cachedList: readonly string[] = EMPTY

export function parseRecentlyViewed(raw: string | null): readonly string[] {
  if (!raw) {
    return EMPTY
  }
  try {
    const value: unknown = JSON.parse(raw)
    if (!Array.isArray(value)) {
      return EMPTY
    }
    const slugs = value.filter((v): v is string => typeof v === 'string' && SLUG.test(v))
    return Object.freeze([...new Set(slugs)].slice(0, MAX_RECENTLY_VIEWED))
  } catch {
    return EMPTY
  }
}

/** Pure helper: moves `slug` to the front, deduplicating and capping at MAX_RECENTLY_VIEWED. */
export function prependRecentlyViewed(
  current: readonly string[],
  slug: string,
): readonly string[] {
  if (!SLUG.test(slug)) {
    return current
  }
  return Object.freeze([slug, ...current.filter((s) => s !== slug)].slice(0, MAX_RECENTLY_VIEWED))
}

export function readRecentlyViewed(): readonly string[] {
  let raw: string | null = null
  try {
    raw = sessionStorage.getItem(RECENTLY_VIEWED_STORAGE_KEY)
  } catch {
    return EMPTY
  }
  if (raw === cachedRaw) {
    return cachedList
  }
  cachedRaw = raw
  cachedList = parseRecentlyViewed(raw)
  return cachedList
}

export function serverRecentlyViewed(): readonly string[] {
  return EMPTY
}

export function recordRecentlyViewed(slug: string): readonly string[] {
  const next = prependRecentlyViewed(readRecentlyViewed(), slug)
  try {
    sessionStorage.setItem(RECENTLY_VIEWED_STORAGE_KEY, JSON.stringify(next))
  } catch {
    // Storage blocked (private mode, settings): skip silently.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT))
  return next
}

export function subscribeRecentlyViewed(onChange: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, onChange)
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange)
  }
}

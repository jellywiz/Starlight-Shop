'use client'

/**
 * The visitor's saved pieces (U14), kept in this browser only (localStorage; no cookie,
 * no account, nothing sent to the server until the Saved page asks for the pieces'
 * current details). Only product slugs are stored, newest first; a piece that is later
 * unpublished simply no longer appears.
 */
export const FAVOURITES_STORAGE_KEY = 'sl-favourites'
const CHANGE_EVENT = 'sl-favourites-change'
export const MAX_FAVOURITES = 50
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

const EMPTY: readonly string[] = Object.freeze([])
let cachedRaw: string | null = null
let cachedList: readonly string[] = EMPTY

/** The saved slugs. Returns the same array until storage changes (useSyncExternalStore). */
export function readFavourites(): readonly string[] {
  let raw: string | null = null
  try {
    raw = localStorage.getItem(FAVOURITES_STORAGE_KEY)
  } catch {
    return EMPTY
  }
  if (raw === cachedRaw) {
    return cachedList
  }
  cachedRaw = raw
  cachedList = parseFavourites(raw)
  return cachedList
}

export function parseFavourites(raw: string | null): readonly string[] {
  if (!raw) {
    return EMPTY
  }
  try {
    const value: unknown = JSON.parse(raw)
    if (!Array.isArray(value)) {
      return EMPTY
    }
    const slugs = value.filter((v): v is string => typeof v === 'string' && SLUG.test(v))
    return Object.freeze([...new Set(slugs)].slice(0, MAX_FAVOURITES))
  } catch {
    return EMPTY
  }
}

export function serverFavourites(): readonly string[] {
  return EMPTY
}

function write(slugs: readonly string[]): void {
  try {
    localStorage.setItem(FAVOURITES_STORAGE_KEY, JSON.stringify(slugs))
  } catch {
    // Storage blocked (private mode, settings): nothing can be remembered.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

/** Saves or forgets a piece; returns whether it is saved afterwards. */
export function toggleFavourite(slug: string): boolean {
  const current = readFavourites()
  if (current.includes(slug)) {
    write(current.filter((s) => s !== slug))
    return false
  }
  write([slug, ...current].slice(0, MAX_FAVOURITES))
  return true
}

export function removeFavourites(slugs: readonly string[]): void {
  const gone = new Set(slugs)
  write(readFavourites().filter((s) => !gone.has(s)))
}

export function clearFavourites(): void {
  write([])
}

/** For useSyncExternalStore: other tabs (storage event) and this tab (custom event). */
export function subscribeFavourites(onChange: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === FAVOURITES_STORAGE_KEY || event.key === null) {
      onChange()
    }
  }
  window.addEventListener('storage', onStorage)
  window.addEventListener(CHANGE_EVENT, onChange)
  return () => {
    window.removeEventListener('storage', onStorage)
    window.removeEventListener(CHANGE_EVENT, onChange)
  }
}

'use client'

import { useSyncExternalStore } from 'react'

export type Theme = 'dark' | 'light'
export type ThemeMode = Theme | 'auto'

/** localStorage key of the visitor's explicit choice; absent means "follow the system". */
export const THEME_STORAGE_KEY = 'sl-theme'

// Keep the choice for this page even when browser storage is blocked.
let pageChoice: ThemeMode | null = null

/** Next mode in the cycle: auto -> opposite explicit -> matching explicit -> auto. */
function nextThemeMode(mode: ThemeMode, system: Theme): ThemeMode {
  if (mode === 'auto') {
    return system === 'dark' ? 'light' : 'dark'
  }
  return mode !== system ? system : 'auto'
}

/**
 * Runs before paint (inline in the document head) so the first frame already has the
 * right theme and toggle icon: the visitor's saved choice, otherwise the system setting.
 */
export const THEME_INIT_SCRIPT = `(function(){try{var s=localStorage.getItem('${THEME_STORAGE_KEY}');var m=s==='dark'||s==='light'?s:'auto';var sys=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';var t=m==='auto'?sys:m;var n=m==='auto'?(sys==='dark'?'light':'dark'):(m!==sys?sys:'auto');var d=document.documentElement;d.setAttribute('data-theme',t);d.setAttribute('data-theme-next',n);}catch(e){var d=document.documentElement;d.setAttribute('data-theme','light');d.setAttribute('data-theme-next','dark');}})();`

function storedMode(): ThemeMode {
  if (pageChoice !== null) {
    return pageChoice
  }
  try {
    const value = localStorage.getItem(THEME_STORAGE_KEY)
    return value === 'dark' || value === 'light' ? value : 'auto'
  } catch {
    return 'auto'
  }
}

function systemTheme(): Theme {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function currentNextMode(): ThemeMode {
  const value = document.documentElement.getAttribute('data-theme-next')
  return value === 'dark' || value === 'light' || value === 'auto' ? value : 'dark'
}

function applyTheme(mode: ThemeMode, system: Theme) {
  const effective: Theme = mode === 'auto' ? system : mode
  const next = nextThemeMode(mode, system)
  const root = document.documentElement
  if (root.getAttribute('data-theme') !== effective) {
    root.setAttribute('data-theme', effective)
  }
  if (root.getAttribute('data-theme-next') !== next) {
    root.setAttribute('data-theme-next', next)
  }
}

/** Keep the document in sync with the preference, including after layout navigation. */
function subscribe(onChange: () => void) {
  const media = window.matchMedia('(prefers-color-scheme: dark)')
  const syncTheme = () => {
    applyTheme(storedMode(), media.matches ? 'dark' : 'light')
    onChange()
  }
  // React can remove the manually set attribute when a locale layout remounts.
  // Restore it before paint; applyTheme is idempotent so observing it cannot loop.
  const observer = new MutationObserver(syncTheme)
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme', 'data-theme-next'],
  })
  const onStorage = (event: StorageEvent) => {
    if (event.key === THEME_STORAGE_KEY || event.key === null) {
      pageChoice = null
      syncTheme()
    }
  }
  media.addEventListener('change', syncTheme)
  window.addEventListener('storage', onStorage)
  // Also covers a remount that removed the attribute while no observer was subscribed.
  syncTheme()
  return () => {
    observer.disconnect()
    media.removeEventListener('change', syncTheme)
    window.removeEventListener('storage', onStorage)
  }
}

/**
 * Light / dark / follow-system switch for the public site. All three icons are rendered
 * and shown via CSS (`data-theme-next` set before paint), so dark mode never flashes the
 * wrong icon on load (P3-4).
 */
export function ThemeToggle({
  labels,
}: {
  labels: { toDark: string; toLight: string; toAuto: string }
}) {
  const next = useSyncExternalStore<ThemeMode | null>(subscribe, currentNextMode, () => null)

  const label =
    next === 'light' ? labels.toLight : next === 'auto' ? labels.toAuto : labels.toDark

  const toggle = () => {
    const sys = systemTheme()
    const target = nextThemeMode(storedMode(), sys)
    pageChoice = target
    applyTheme(target, sys)
    try {
      if (target === 'auto') {
        localStorage.removeItem(THEME_STORAGE_KEY)
      } else {
        localStorage.setItem(THEME_STORAGE_KEY, target)
      }
    } catch {
      /* private mode or blocked storage: the choice lasts for this page only */
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className="theme-toggle rounded-full p-1.5 text-emphasis hover:bg-surface-2 sm:p-2"
      aria-label={label}
      title={label}
      data-theme-toggle
    >
      {/* Sun: shown when the next tap switches to light mode. */}
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="theme-icon theme-icon--light h-6 w-6 fill-none stroke-current stroke-2"
      >
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" />
      </svg>
      {/* Moon: shown when the next tap switches to dark mode. */}
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="theme-icon theme-icon--dark h-6 w-6 fill-none stroke-current stroke-2"
      >
        <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z" />
      </svg>
      {/* Half-circle contrast icon: shown when the next tap returns to follow system. */}
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="theme-icon theme-icon--auto h-6 w-6 fill-none stroke-current stroke-2"
      >
        <circle cx="12" cy="12" r="8.5" />
        <path d="M12 3.5a8.5 8.5 0 0 1 0 17Z" className="fill-current stroke-none" />
      </svg>
    </button>
  )
}

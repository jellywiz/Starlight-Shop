import { slugify } from '@/lib/slug'

/** Pieces of each section shown on the home page; its own page shows them all. */
export const SECTION_PIECES_ON_HOME = 4

/** Letters of the name kept in the address, so a long name still makes a short link. */
const NAME_PART_MAX = 60

/**
 * A section's address: its English name for people, then its number, which is what finds it
 * ("valentine-3"). The owner may rename a section for the next occasion: links already
 * shared keep working because only the number counts (docs/decisions.md "Sections").
 */
export function sectionAddress(id: number, englishName: string | null | undefined): string {
  const name = slugify(englishName ?? '')
    .slice(0, NAME_PART_MAX)
    .replace(/-+$/, '')
  return `${name || 'section'}-${id}`
}

/** The number at the end of a section's address, or null when it cannot be one. */
export function sectionIdFrom(address: string): number | null {
  const match = /^[a-z0-9]+(?:-[a-z0-9]+)*-([1-9]\d{0,8})$/.exec(address)
  return match ? Number(match[1]) : null
}

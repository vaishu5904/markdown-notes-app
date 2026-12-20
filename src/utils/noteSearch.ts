import type { Note } from '../types'

export function filterNotes(
  notes: readonly Note[],
  searchQuery: string,
  selectedTagId: string | null,
): Note[] {
  const term = searchQuery.trim().toLocaleLowerCase()

  return [...notes]
    .sort((first, second) => Number(second.pinned) - Number(first.pinned))
    .filter((note) => {
      const hasTag =
        !selectedTagId || note.tags.some((tag) => tag.id === selectedTagId)
      const matchesSearch =
        !term ||
        note.title.toLocaleLowerCase().includes(term) ||
        note.content.toLocaleLowerCase().includes(term) ||
        note.tags.some((tag) => tag.name.toLocaleLowerCase().includes(term))

      return hasTag && matchesSearch
    })
}

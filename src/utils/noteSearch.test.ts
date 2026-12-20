import { describe, expect, it } from 'vitest'
import { sampleNotes } from '../data/notes'
import { filterNotes } from './noteSearch'

describe('filterNotes', () => {
  it('searches titles, content, and tag names', () => {
    expect(filterNotes(sampleNotes, 'lecture note', null)).toHaveLength(1)
    expect(filterNotes(sampleNotes, 'farmers market', null)).toHaveLength(1)
    expect(filterNotes(sampleNotes, 'reading', null)).toHaveLength(1)
  })

  it('combines tag filters and search without changing the source order', () => {
    const notes = [...sampleNotes]
    const results = filterNotes(notes, 'class', 'class')

    expect(results.map((note) => note.id)).toEqual([
      'lecture-notes',
      'project-thoughts',
      'css-reminders',
    ])
    expect(notes.map((note) => note.id)).toEqual(
      sampleNotes.map((note) => note.id),
    )
  })

  it('sorts pinned notes before unpinned notes', () => {
    const notes = sampleNotes.map((note) => ({
      ...note,
      pinned: note.id === 'weekend',
    }))

    expect(filterNotes(notes, '', null)[0].id).toBe('weekend')
  })
})

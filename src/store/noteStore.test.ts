import { beforeEach, describe, expect, it } from 'vitest'
import { sampleNotes } from '../data/notes'
import type { Note } from '../types'
import { useNoteStore } from './noteStore'

beforeEach(() => {
  localStorage.clear()
  useNoteStore.setState({
    notes: sampleNotes,
    selectedNoteId: sampleNotes[0].id,
    theme: 'light',
  })
})

describe('note store', () => {
  it('adds, edits, selects, and deletes notes', () => {
    const store = useNoteStore.getState()
    const newNoteId = store.addNote()

    expect(useNoteStore.getState().selectedNoteId).toBe(newNoteId)
    useNoteStore.getState().updateNote(newNoteId, { title: 'Test note' })
    expect(
      useNoteStore.getState().notes.find((note) => note.id === newNoteId)?.title,
    ).toBe('Test note')

    useNoteStore.getState().deleteNote(newNoteId)
    expect(useNoteStore.getState().notes).toHaveLength(sampleNotes.length)
    expect(useNoteStore.getState().selectedNoteId).toBe(sampleNotes[0].id)
  })

  it('imports missing notes without duplicating or overwriting existing ones', () => {
    const existing = sampleNotes[0]
    const imported: Note = {
      ...sampleNotes[1],
      id: 'imported-note',
      title: 'Imported note',
    }

    const count = useNoteStore.getState().importNotes([
      { ...existing, title: 'Backup copy' },
      imported,
    ])

    expect(count).toBe(1)
    expect(useNoteStore.getState().notes[0]).toEqual(imported)
    expect(useNoteStore.getState().notes.find((note) => note.id === existing.id)?.title)
      .toBe(existing.title)
  })

  it('toggles pinning and persists the theme preference', () => {
    const noteId = sampleNotes[0].id
    useNoteStore.getState().togglePin(noteId)
    useNoteStore.getState().toggleTheme()

    expect(useNoteStore.getState().notes[0].pinned).toBe(true)
    expect(useNoteStore.getState().theme).toBe('dark')

    const persisted = JSON.parse(localStorage.getItem('papertrail-notes') ?? '{}')
    expect(persisted.state.theme).toBe('dark')
    expect(persisted.state.notes[0].pinned).toBe(true)
  })
})

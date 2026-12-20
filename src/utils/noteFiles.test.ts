import { describe, expect, it } from 'vitest'
import { sampleNotes } from '../data/notes'
import {
  parseNotesFile,
  safeFileName,
  serializeNoteMarkdown,
  serializeNotesJson,
} from './noteFiles'

describe('note file helpers', () => {
  it('round-trips the JSON backup format', () => {
    const json = serializeNotesJson(sampleNotes)

    expect(parseNotesFile('backup.json', json)).toEqual(sampleNotes)
  })

  it('imports a Markdown file using its first heading as the note title', () => {
    const [note] = parseNotesFile(
      'class-notes.md',
      '# Monday class\n\nRemember to ask about the reading.',
    )

    expect(note.title).toBe('Monday class')
    expect(note.content).toContain('Remember to ask about the reading.')
    expect(note.pinned).toBe(false)
  })

  it('rejects invalid JSON and unsupported extensions', () => {
    expect(() => parseNotesFile('broken.json', '{')).toThrow('not valid JSON')
    expect(() => parseNotesFile('notes.txt', 'notes')).toThrow(
      'not a supported file type',
    )
  })

  it('exports Markdown and sanitizes filenames', () => {
    expect(serializeNoteMarkdown(sampleNotes[0])).toContain(
      '# The shape of a good lecture note',
    )
    expect(safeFileName('notes: week 1?')).toBe('notes-week-1')
  })
})

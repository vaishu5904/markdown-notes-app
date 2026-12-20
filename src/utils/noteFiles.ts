import type { Note, Tag } from '../types'

interface NotesBackup {
  format: 'papertrail-notes'
  version: 1
  notes: Note[]
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isTag(value: unknown): value is Tag {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.name === 'string'
  )
}

function validateImportedNote(value: unknown): Note {
  if (
    !isRecord(value) ||
    typeof value.id !== 'string' ||
    typeof value.title !== 'string' ||
    typeof value.content !== 'string' ||
    typeof value.updatedAt !== 'string' ||
    !Array.isArray(value.tags) ||
    !value.tags.every(isTag) ||
    (value.pinned !== undefined && typeof value.pinned !== 'boolean')
  ) {
    throw new Error('The JSON file contains an invalid note.')
  }

  return {
    id: value.id,
    title: value.title,
    content: value.content,
    updatedAt: value.updatedAt,
    tags: value.tags,
    pinned: value.pinned === true,
  }
}

function noteTitleFromMarkdown(fileName: string, content: string) {
  const heading = content.match(/^#\s+(.+)$/m)?.[1]?.trim()
  if (heading) return heading
  return fileName.replace(/\.(md|markdown)$/i, '') || 'Imported note'
}

export function serializeNotesJson(notes: readonly Note[]): string {
  const backup: NotesBackup = {
    format: 'papertrail-notes',
    version: 1,
    notes: [...notes],
  }

  return `${JSON.stringify(backup, null, 2)}\n`
}

export function serializeNoteMarkdown(note: Note): string {
  const heading = note.title.trim() ? `# ${note.title.trim()}\n\n` : ''
  return `${heading}${note.content.trimEnd()}\n`
}

export function parseNotesFile(fileName: string, contents: string): Note[] {
  const lowerFileName = fileName.toLocaleLowerCase()

  if (lowerFileName.endsWith('.json')) {
    let parsed: unknown
    try {
      parsed = JSON.parse(contents)
    } catch {
      throw new Error(`${fileName} is not valid JSON.`)
    }

    const rawNotes = Array.isArray(parsed)
      ? parsed
      : isRecord(parsed) &&
          parsed.format === 'papertrail-notes' &&
          parsed.version === 1 &&
          Array.isArray(parsed.notes)
        ? parsed.notes
        : null

    if (!rawNotes) {
      throw new Error(`${fileName} is not a Papertrail notes backup.`)
    }

    return rawNotes.map(validateImportedNote)
  }

  if (
    lowerFileName.endsWith('.md') ||
    lowerFileName.endsWith('.markdown')
  ) {
    return [
      {
        id: crypto.randomUUID(),
        title: noteTitleFromMarkdown(fileName, contents),
        content: contents,
        updatedAt: 'Imported',
        tags: [],
        pinned: false,
      },
    ]
  }

  throw new Error(`${fileName} is not a supported file type.`)
}

export function safeFileName(value: string): string {
  return (
    value
      .trim()
      .replace(/[<>:"/\\|?*\u0000-\u001f]/g, '-')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^[.-]+|[.-]+$/g, '') || 'note'
  )
}

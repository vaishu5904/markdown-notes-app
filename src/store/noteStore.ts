import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { sampleNotes } from '../data/notes'
import type {
  Note,
  NoteChanges,
  Tag,
  ThemePreference,
} from '../types'

interface NoteStore {
  notes: Note[]
  selectedNoteId: string | null
  theme: ThemePreference
  addNote: () => string
  updateNote: (noteId: string, changes: NoteChanges) => void
  importNotes: (notes: Note[]) => number
  deleteNote: (noteId: string) => void
  selectNote: (noteId: string) => void
  togglePin: (noteId: string) => void
  toggleTheme: () => void
}

interface PersistedNote extends Omit<Note, 'pinned'> {
  pinned?: boolean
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

function isPersistedNote(value: unknown): value is PersistedNote {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.title === 'string' &&
    typeof value.content === 'string' &&
    typeof value.updatedAt === 'string' &&
    Array.isArray(value.tags) &&
    value.tags.every(isTag) &&
    (value.pinned === undefined || typeof value.pinned === 'boolean')
  )
}

function migrateStore(persistedState: unknown) {
  if (
    !isRecord(persistedState) ||
    !Array.isArray(persistedState.notes) ||
    !persistedState.notes.every(isPersistedNote)
  ) {
    throw new Error('Saved notes could not be migrated.')
  }

  return {
    notes: persistedState.notes.map((note) => ({
      ...note,
      pinned: note.pinned ?? false,
    })),
    selectedNoteId:
      typeof persistedState.selectedNoteId === 'string'
        ? persistedState.selectedNoteId
        : null,
    theme: persistedState.theme === 'dark' ? 'dark' : 'light',
  } satisfies Pick<NoteStore, 'notes' | 'selectedNoteId' | 'theme'>
}

export const useNoteStore = create<NoteStore>()(
  persist(
    (set) => ({
      notes: sampleNotes,
      selectedNoteId: sampleNotes[0]?.id ?? null,
      theme: 'light',
      addNote: () => {
        const note: Note = {
          id: crypto.randomUUID(),
          title: '',
          content: '',
          updatedAt: 'Just now',
          tags: [],
          pinned: false,
        }

        set((state) => ({
          notes: [note, ...state.notes],
          selectedNoteId: note.id,
        }))

        return note.id
      },
      updateNote: (noteId, changes) =>
        set((state) => ({
          notes: state.notes.map((note) =>
            note.id === noteId
              ? { ...note, ...changes, updatedAt: 'Just now' }
              : note,
          ),
        })),
      importNotes: (incomingNotes) => {
        let importedCount = 0

        set((state) => {
          const knownIds = new Set(state.notes.map((note) => note.id))
          const newNotes = incomingNotes.filter((note) => {
            if (knownIds.has(note.id)) return false
            knownIds.add(note.id)
            return true
          })
          importedCount = newNotes.length

          return newNotes.length > 0
            ? {
                notes: [...newNotes, ...state.notes],
                selectedNoteId: newNotes[0].id,
              }
            : state
        })

        return importedCount
      },
      deleteNote: (noteId) =>
        set((state) => {
          const notes = state.notes.filter((note) => note.id !== noteId)

          return {
            notes,
            selectedNoteId:
              state.selectedNoteId === noteId
                ? (notes[0]?.id ?? null)
                : state.selectedNoteId,
          }
        }),
      selectNote: (noteId) => set({ selectedNoteId: noteId }),
      togglePin: (noteId) =>
        set((state) => ({
          notes: state.notes.map((note) =>
            note.id === noteId
              ? { ...note, pinned: !note.pinned, updatedAt: 'Just now' }
              : note,
          ),
        })),
      toggleTheme: () =>
        set((state) => ({
          theme: state.theme === 'light' ? 'dark' : 'light',
        })),
    }),
    {
      name: 'papertrail-notes',
      storage: createJSONStorage(() => localStorage),
      version: 2,
      migrate: migrateStore,
      partialize: (state) => ({
        notes: state.notes,
        selectedNoteId: state.selectedNoteId,
        theme: state.theme,
      }),
    },
  ),
)

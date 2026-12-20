import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type ReactNode,
} from 'react'
import { NoteEditor } from './components/NoteEditor'
import { availableTags } from './data/notes'
import { useNoteStore } from './store/noteStore'
import {
  parseNotesFile,
  safeFileName,
  serializeNoteMarkdown,
  serializeNotesJson,
} from './utils/noteFiles'
import { filterNotes } from './utils/noteSearch'

function getPreview(content: string, searchTerm: string) {
  const preview = content.replace(/[#*_`>-]/g, '').replace(/\s+/g, ' ').trim()
  const matchIndex = preview.toLocaleLowerCase().indexOf(searchTerm.toLocaleLowerCase())

  if (!searchTerm || matchIndex < 0 || matchIndex < 75) {
    return preview.length > 120 ? `${preview.slice(0, 120)}…` : preview
  }

  const start = Math.max(0, matchIndex - 45)
  const end = Math.min(preview.length, matchIndex + 75)
  return `${start > 0 ? '…' : ''}${preview.slice(start, end)}${end < preview.length ? '…' : ''}`
}

function highlightMatch(text: string, searchTerm: string): ReactNode {
  const term = searchTerm.trim()
  if (!term) return text

  const escapedTerm = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const parts = text.split(new RegExp(`(${escapedTerm})`, 'ig'))

  return parts.map((part, index) =>
    part.toLocaleLowerCase() === term.toLocaleLowerCase()
      ? <mark key={`${part}-${index}`}>{part}</mark>
      : part,
  )
}

function App() {
  const notes = useNoteStore((state) => state.notes)
  const selectedNoteId = useNoteStore((state) => state.selectedNoteId)
  const theme = useNoteStore((state) => state.theme)
  const updateNote = useNoteStore((state) => state.updateNote)
  const selectStoredNote = useNoteStore((state) => state.selectNote)
  const addNote = useNoteStore((state) => state.addNote)
  const importNotes = useNoteStore((state) => state.importNotes)
  const deleteNote = useNoteStore((state) => state.deleteNote)
  const togglePin = useNoteStore((state) => state.togglePin)
  const toggleTheme = useNoteStore((state) => state.toggleTheme)
  const [mobileView, setMobileView] = useState<'list' | 'editor'>('list')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedTagId, setSelectedTagId] = useState<string | null>(null)
  const [transferStatus, setTransferStatus] = useState('')
  const searchInputRef = useRef<HTMLInputElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const activeNote =
    notes.find((note) => note.id === selectedNoteId) ?? null
  const visibleNotes = useMemo(
    () => filterNotes(notes, searchQuery, selectedTagId),
    [notes, searchQuery, selectedTagId],
  )

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

  function selectNote(noteId: string) {
    selectStoredNote(noteId)
    setMobileView('editor')
  }

  function createNote() {
    addNote()
    setMobileView('editor')
  }

  function deleteActiveNote() {
    if (activeNote) {
      deleteNote(activeNote.id)
      setMobileView('list')
    }
  }

  function downloadFile(fileName: string, contents: string, mimeType: string) {
    const url = URL.createObjectURL(new Blob([contents], { type: mimeType }))
    const link = document.createElement('a')
    link.href = url
    link.download = fileName
    document.body.append(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  function exportJson() {
    downloadFile(
      'papertrail-notes.json',
      serializeNotesJson(notes),
      'application/json',
    )
    setTransferStatus('Notes exported as JSON.')
  }

  function exportMarkdown() {
    if (!activeNote) return

    downloadFile(
      `${safeFileName(activeNote.title)}.md`,
      serializeNoteMarkdown(activeNote),
      'text/markdown',
    )
    setTransferStatus(`“${activeNote.title || 'Untitled note'}” exported as Markdown.`)
  }

  async function importFiles(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget
    const files = Array.from(input.files ?? [])
    if (files.length === 0) return

    try {
      const importedNotes = (
        await Promise.all(
          files.map(async (file) =>
            parseNotesFile(file.name, await file.text()),
          ),
        )
      ).flat()

      if (importedNotes.length === 0) {
        setTransferStatus('The selected files did not contain any notes.')
        return
      }

      const importedCount = importNotes(importedNotes)
      setTransferStatus(
        importedCount > 0
          ? `${importedCount} note${importedCount === 1 ? '' : 's'} imported.`
          : 'Those notes are already in your workspace.',
      )
    } catch (error) {
      setTransferStatus(
        error instanceof Error ? error.message : 'Could not import the selected files.',
      )
    } finally {
      input.value = ''
    }
  }

  useEffect(() => {
    function handleGlobalShortcut(event: KeyboardEvent) {
      const key = event.key.toLowerCase()
      const modifier = event.ctrlKey || event.metaKey

      if (modifier && key === 'n') {
        event.preventDefault()
        createNote()
        return
      }

      if (modifier && key === 'k') {
        event.preventDefault()
        searchInputRef.current?.focus()
        return
      }

      const target = event.target
      const isEditing =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        (target instanceof HTMLElement && target.isContentEditable)

      if (key === '/' && !modifier && !isEditing) {
        event.preventDefault()
        searchInputRef.current?.focus()
      }
    }

    window.addEventListener('keydown', handleGlobalShortcut)
    return () => window.removeEventListener('keydown', handleGlobalShortcut)
  }, [])

  return (
    <main className={`app-frame mobile-${mobileView}`}>
      <aside className="sidebar" aria-label="Workspace navigation">
        <a className="brand" href="#" aria-label="Papertrail home">
          <span className="brand-mark" aria-hidden="true">
            p
          </span>
          <span>papertrail</span>
        </a>

        <div className="workspace-label">YOUR SPACE</div>
        <button
          aria-pressed={selectedTagId === null}
          className={`nav-item${selectedTagId === null ? ' nav-item-active' : ''}`}
          onClick={() => setSelectedTagId(null)}
          type="button"
        >
          <span className="nav-icon" aria-hidden="true">
            ▤
          </span>
          <span>All notes</span>
          <span className="nav-count">{notes.length}</span>
        </button>
        <div className="sidebar-rule" />
        <div className="workspace-label">A LITTLE ORGANIZED</div>
        {availableTags.map((tag) => (
          <button
            aria-pressed={selectedTagId === tag.id}
            className={`sidebar-tags${selectedTagId === tag.id ? ' sidebar-tag-active' : ''}`}
            key={tag.id}
            onClick={() =>
              setSelectedTagId((current) => current === tag.id ? null : tag.id)
            }
            type="button"
          >
            <span className={`tag-dot tag-dot-${tag.id}`} />
            <span>{tag.name}</span>
          </button>
        ))}

        <div className="sidebar-bottom">
          <span className="avatar">A</span>
          <span className="profile-copy">
            <strong>Alex Morgan</strong>
            <span>Personal workspace</span>
          </span>
          <span className="profile-more" aria-hidden="true">
            ···
          </span>
        </div>
      </aside>

      <section className="note-list" aria-label="Notes">
        <div className="list-heading">
          <div className="list-heading-top">
            <div className="eyebrow">YOUR SPACE</div>
            <button
              aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
              className="theme-toggle"
              onClick={toggleTheme}
              title={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
              type="button"
            >
              {theme === 'light' ? '☾' : '☀'}
            </button>
          </div>
          <h1>{availableTags.find((tag) => tag.id === selectedTagId)?.name ?? 'All notes'}</h1>
          <p>A place for things worth remembering.</p>
        </div>
        <label className="search-box">
          <span className="search-icon" aria-hidden="true">⌕</span>
          <input
            ref={searchInputRef}
            aria-label="Search notes"
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search notes, words, tags..."
            type="search"
            title="Search notes (Ctrl/Cmd+K)"
            value={searchQuery}
          />
          {searchQuery && (
            <button
              aria-label="Clear search"
              className="clear-search"
              onClick={() => setSearchQuery('')}
              type="button"
            >
              ×
            </button>
          )}
        </label>
        <div className="mobile-tag-filters" aria-label="Filter notes by tag">
          {availableTags.map((tag) => (
            <button
              aria-pressed={selectedTagId === tag.id}
              className={`tag-filter-chip${selectedTagId === tag.id ? ' is-active' : ''}`}
              key={tag.id}
              onClick={() =>
                setSelectedTagId((current) => current === tag.id ? null : tag.id)
              }
              type="button"
            >
              {tag.name}
            </button>
          ))}
        </div>
        <div className="list-tools">
          <span className="list-count">{visibleNotes.length} {visibleNotes.length === 1 ? 'note' : 'notes'}</span>
          <div className="list-actions">
            <details className="transfer-menu">
              <summary aria-label="Import or export notes" title="Import or export notes">
                ⇩
              </summary>
              <div className="transfer-menu-items">
                <button onClick={exportJson} type="button">Export all as JSON</button>
                <button
                  disabled={!activeNote}
                  onClick={exportMarkdown}
                  type="button"
                >
                  Export current note as Markdown
                </button>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  type="button"
                >
                  Import JSON or Markdown
                </button>
              </div>
            </details>
            <input
              ref={fileInputRef}
              accept=".json,.md,.markdown,application/json,text/markdown"
              aria-label="Import notes file"
              className="visually-hidden"
              multiple
              onChange={importFiles}
              type="file"
            />
            <button
              className="new-note-button"
              onClick={createNote}
              title="New note (Ctrl/Cmd+N)"
              type="button"
            >
              <span aria-hidden="true">+</span> New note
            </button>
          </div>
        </div>
        {transferStatus && (
          <p className="transfer-status" role="status">{transferStatus}</p>
        )}
        <div className="notes" aria-live="polite">
          {visibleNotes.map((note) => (
            <button
              className={`note-card${note.id === selectedNoteId ? ' note-card-active' : ''}`}
              key={note.id}
              onClick={() => selectNote(note.id)}
              type="button"
              aria-pressed={note.id === selectedNoteId}
            >
              <span className="note-card-top">
                <span className="note-date">{note.updatedAt}</span>
                <span className="note-card-indicators">
                  {note.pinned && <span className="pin-indicator" title="Pinned">★</span>}
                  <span className="note-card-menu" aria-hidden="true">···</span>
                </span>
              </span>
              <span className="note-card-title">
                {highlightMatch(note.title || 'Untitled note', searchQuery)}
              </span>
              <span className="note-preview">
                {highlightMatch(getPreview(note.content, searchQuery), searchQuery)}
              </span>
              <span className="note-card-tags">
                {note.tags.map((tag) => (
                  <span className={`tag-chip tag-${tag.id}`} key={tag.id}>
                    {highlightMatch(tag.name, searchQuery)}
                  </span>
                ))}
              </span>
            </button>
          ))}
        </div>
        {visibleNotes.length === 0 ? (
          <div className="empty-search">
            <p>No notes found.</p>
            <button
              onClick={() => {
                setSearchQuery('')
                setSelectedTagId(null)
              }}
              type="button"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <p className="list-footnote">
            {visibleNotes.length < notes.length ? 'Filtered notes' : 'That’s everything for now.'}
          </p>
        )}
      </section>

      <section className="editor-panel" aria-label="Note editor">
        {activeNote ? (
          <NoteEditor
            key={activeNote.id}
            note={activeNote}
            theme={theme}
            onBack={() => setMobileView('list')}
            onDelete={deleteActiveNote}
            onTogglePin={() => togglePin(activeNote.id)}
            onToggleTheme={toggleTheme}
            updateNote={updateNote}
          />
        ) : (
          <>
            <div className="empty-editor">
              <h2>No notes yet</h2>
              <p>Start with a blank page and add a thought.</p>
              <button className="new-note-button" onClick={createNote} type="button">
                <span aria-hidden="true">+</span> New note
              </button>
            </div>
            <footer className="editor-footer">
              <span>Markdown</span>
              <span>Made for little thoughts <span className="heart">♥</span></span>
            </footer>
          </>
        )}
      </section>
    </main>
  )
}

export default App

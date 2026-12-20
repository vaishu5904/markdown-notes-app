import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react'
import ReactMarkdown from 'react-markdown'
import rehypeRaw from 'rehype-raw'
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize'
import remarkGfm from 'remark-gfm'
import { useDebounce } from '../hooks/useDebounce'
import { availableTags } from '../data/notes'
import type { Note, NoteChanges, ThemePreference } from '../types'
import {
  formatMarkdown,
  type MarkdownFormat,
} from '../utils/markdownFormatting'

interface NoteEditorProps {
  note: Note
  theme: ThemePreference
  onBack: () => void
  onDelete: () => void
  onTogglePin: () => void
  onToggleTheme: () => void
  updateNote: (noteId: string, changes: NoteChanges) => void
}

interface EditorSnapshot {
  value: string
  selectionStart: number
  selectionEnd: number
}

const toolbarGroups: { label: string; display: string; format: MarkdownFormat }[][] = [
  [
    { label: 'Bold', display: 'B', format: 'bold' },
    { label: 'Italic', display: 'I', format: 'italic' },
    { label: 'Underline', display: 'U', format: 'underline' },
    { label: 'Strikethrough', display: 'S', format: 'strikethrough' },
  ],
  [
    { label: 'Heading 1', display: 'H1', format: 'heading1' },
    { label: 'Heading 2', display: 'H2', format: 'heading2' },
  ],
  [
    { label: 'Bullet list', display: '• List', format: 'bulletList' },
    { label: 'Numbered list', display: '1. List', format: 'numberedList' },
  ],
  [
    { label: 'Link', display: 'Link', format: 'link' },
    { label: 'Inline code', display: '</>', format: 'inlineCode' },
    { label: 'Code block', display: '{ }', format: 'codeBlock' },
    { label: 'Table', display: 'Table', format: 'table' },
  ],
]

const markdownSchema = {
  ...defaultSchema,
  tagNames: [...(defaultSchema.tagNames ?? []), 'u'],
}

export function NoteEditor({
  note,
  theme,
  onBack,
  onDelete,
  onTogglePin,
  onToggleTheme,
  updateNote,
}: NoteEditorProps) {
  const [titleDraft, setTitleDraft] = useState(note.title)
  const [contentDraft, setContentDraft] = useState(note.content)
  const [saveState, setSaveState] = useState<'saved' | 'saving'>('saved')
  const draftRef = useRef({ title: titleDraft, content: contentDraft })
  const savedDraftRef = useRef({ title: note.title, content: note.content })
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const undoStack = useRef<EditorSnapshot[]>([])
  const redoStack = useRef<EditorSnapshot[]>([])
  const debouncedTitle = useDebounce(titleDraft, 450)
  const debouncedContent = useDebounce(contentDraft, 450)
  const wordCount = contentDraft.trim().split(/\s+/).filter(Boolean).length

  draftRef.current = { title: titleDraft, content: contentDraft }

  useEffect(() => {
    const savedDraft = { title: debouncedTitle, content: debouncedContent }
    savedDraftRef.current = savedDraft
    if (savedDraft.title !== note.title || savedDraft.content !== note.content) {
      updateNote(note.id, {
        title: savedDraft.title,
        content: savedDraft.content,
      })
    }
    setSaveState('saved')
  }, [
    debouncedContent,
    debouncedTitle,
    note.content,
    note.id,
    note.title,
    updateNote,
  ])

  useEffect(
    () => () => {
      const currentDraft = draftRef.current
      const savedDraft = savedDraftRef.current
      if (
        currentDraft.title !== savedDraft.title ||
        currentDraft.content !== savedDraft.content
      ) {
        updateNote(note.id, currentDraft)
      }
    },
    [note.id, updateNote],
  )

  function toggleTag(tagId: string) {
    const tagIsSelected = note.tags.some((tag) => tag.id === tagId)
    const tag = availableTags.find((availableTag) => availableTag.id === tagId)
    if (!tag) return

    const tags = tagIsSelected
      ? note.tags.filter((noteTag) => noteTag.id !== tagId)
      : [...note.tags, tag]

    updateNote(note.id, { tags })
  }

  function pushSnapshot(
    stack: React.MutableRefObject<EditorSnapshot[]>,
    snapshot: EditorSnapshot,
  ) {
    stack.current = [...stack.current, snapshot].slice(-100)
  }

  function updateContent(
    value: string,
    selectionStart: number,
    selectionEnd: number,
  ) {
    const textarea = textareaRef.current
    pushSnapshot(undoStack, {
      value: contentDraft,
      selectionStart: textarea?.selectionStart ?? contentDraft.length,
      selectionEnd: textarea?.selectionEnd ?? contentDraft.length,
    })
    redoStack.current = []
    setContentDraft(value)
    setSaveState('saving')
    requestAnimationFrame(() => {
      textareaRef.current?.focus()
      textareaRef.current?.setSelectionRange(selectionStart, selectionEnd)
    })
  }

  function handleContentChange(value: string) {
    const textarea = textareaRef.current
    pushSnapshot(undoStack, {
      value: contentDraft,
      selectionStart: Math.min(textarea?.selectionStart ?? contentDraft.length, contentDraft.length),
      selectionEnd: Math.min(textarea?.selectionEnd ?? contentDraft.length, contentDraft.length),
    })
    redoStack.current = []
    setContentDraft(value)
    setSaveState('saving')
  }

  function restoreSnapshot(
    from: React.MutableRefObject<EditorSnapshot[]>,
    to: React.MutableRefObject<EditorSnapshot[]>,
  ) {
    const snapshot = from.current.pop()
    if (!snapshot) return

    const textarea = textareaRef.current
    pushSnapshot(to, {
      value: contentDraft,
      selectionStart: textarea?.selectionStart ?? contentDraft.length,
      selectionEnd: textarea?.selectionEnd ?? contentDraft.length,
    })
    setContentDraft(snapshot.value)
    setSaveState('saving')
    requestAnimationFrame(() => {
      textareaRef.current?.focus()
      textareaRef.current?.setSelectionRange(
        snapshot.selectionStart,
        snapshot.selectionEnd,
      )
    })
  }

  function applyFormatting(format: MarkdownFormat) {
    const textarea = textareaRef.current
    if (!textarea) return

    const formatted = formatMarkdown(
      contentDraft,
      textarea.selectionStart,
      textarea.selectionEnd,
      format,
    )
    updateContent(
      formatted.value,
      formatted.selectionStart,
      formatted.selectionEnd,
    )
  }

  function handleEditorKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    const modifier = event.metaKey || event.ctrlKey
    if (!modifier) return

    const key = event.key.toLowerCase()
    if (key === 'z') {
      event.preventDefault()
      restoreSnapshot(
        event.shiftKey ? redoStack : undoStack,
        event.shiftKey ? undoStack : redoStack,
      )
      return
    }
    if (key === 'y' && event.ctrlKey) {
      event.preventDefault()
      restoreSnapshot(redoStack, undoStack)
      return
    }

    const shortcuts: Record<string, MarkdownFormat> = {
      b: 'bold',
      i: 'italic',
      u: 'underline',
    }
    const format = shortcuts[key]
    if (format) {
      event.preventDefault()
      applyFormatting(format)
    }
  }

  return (
    <>
      <header className="editor-toolbar">
        <button className="mobile-back" onClick={onBack} type="button">
          <span aria-hidden="true">←</span> All notes
        </button>
        <div className="breadcrumb">
          <span>All notes</span>
          <span className="breadcrumb-divider">/</span>
          <span className="breadcrumb-current">{note.title || 'Untitled'}</span>
        </div>
        <div className="editor-actions">
          <button
            aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            className="theme-toggle"
            onClick={onToggleTheme}
            title={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            type="button"
          >
            {theme === 'light' ? '☾' : '☀'}
          </button>
          <button
            aria-label={note.pinned ? 'Unpin note' : 'Pin note'}
            aria-pressed={note.pinned}
            className={`pin-note-button${note.pinned ? ' is-pinned' : ''}`}
            onClick={onTogglePin}
            type="button"
          >
            {note.pinned ? '★ Pinned' : '☆ Pin'}
          </button>
          <button
            aria-label="Delete note"
            className="delete-note-button"
            onClick={onDelete}
            type="button"
          >
            Delete
          </button>
          <span className="saved-status" aria-live="polite">
            <span className={`saved-dot${saveState === 'saving' ? ' saving' : ''}`} />
            {saveState === 'saving' ? 'Saving…' : 'Saved in this browser'}
          </span>
        </div>
      </header>
      <div className="markdown-toolbar" role="toolbar" aria-label="Formatting toolbar">
        {toolbarGroups.map((group, groupIndex) => (
          <div className="toolbar-group" key={groupIndex}>
            {group.map((tool) => (
              <button
                aria-label={tool.label}
                className={`format-button format-${tool.format}`}
                key={tool.format}
                onClick={() => applyFormatting(tool.format)}
                onMouseDown={(event) => event.preventDefault()}
                title={tool.label}
                type="button"
              >
                {tool.display}
              </button>
            ))}
          </div>
        ))}
      </div>
      <div className="editor-workspace">
        <section className="editor-content" aria-label="Markdown source">
          <div className="editor-meta">
            <span>Last edited {note.updatedAt.toLowerCase()}</span>
            <span className="meta-divider">·</span>
            <span>{wordCount} words</span>
          </div>
          <input
            aria-label="Note title"
            className="title-input"
            onChange={(event) => {
              setTitleDraft(event.target.value)
              setSaveState('saving')
            }}
            placeholder="Untitled note"
            value={titleDraft}
          />
          <div className="editor-tags" aria-label="Note tags">
            {note.tags.map((tag) => (
              <span className={`tag-chip tag-${tag.id}`} key={tag.id}>
                {tag.name}
              </span>
            ))}
            <details className="tag-picker">
              <summary aria-label="Add or remove tags" className="add-tag">
                +
              </summary>
              <div className="tag-picker-menu">
                {availableTags.map((tag) => {
                  const selected = note.tags.some(
                    (noteTag) => noteTag.id === tag.id,
                  )

                  return (
                    <button
                      aria-pressed={selected}
                      className="tag-choice"
                      key={tag.id}
                      onClick={() => toggleTag(tag.id)}
                      type="button"
                    >
                      <span className={`tag-dot tag-dot-${tag.id}`} />
                      {tag.name}
                      {selected && <span className="tag-check">✓</span>}
                    </button>
                  )
                })}
              </div>
            </details>
          </div>
          <textarea
            ref={textareaRef}
            aria-label="Markdown source"
            className="content-input"
            onChange={(event) => handleContentChange(event.target.value)}
            onKeyDown={handleEditorKeyDown}
            placeholder="Start writing in Markdown..."
            value={contentDraft}
          />
          <div className="editor-hint">
            <span className="hint-mark">↵</span>
            <span>Markdown is saved after you pause.</span>
          </div>
        </section>
        <section className="markdown-preview" aria-label="Live preview">
          <div className="preview-heading">
            <span>PREVIEW</span>
            <span className="preview-live"><span /> Live</span>
          </div>
          <article className="preview-content">
            {contentDraft ? (
              <ReactMarkdown
                rehypePlugins={[rehypeRaw, [rehypeSanitize, markdownSchema]]}
                remarkPlugins={[remarkGfm]}
              >
                {contentDraft}
              </ReactMarkdown>
            ) : (
              <p className="preview-placeholder">Your formatted note will show up here.</p>
            )}
          </article>
        </section>
      </div>
      <footer className="editor-footer">
        <span>Markdown</span>
        <span>Made for little thoughts <span className="heart">♥</span></span>
      </footer>
    </>
  )
}

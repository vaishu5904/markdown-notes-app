import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { sampleNotes } from '../data/notes'
import { NoteEditor } from './NoteEditor'

describe('NoteEditor', () => {
  it('formats selected text, updates the preview, and supports undo', async () => {
    const user = userEvent.setup()
    render(
      <NoteEditor
        note={sampleNotes[0]}
        theme="light"
        onBack={vi.fn()}
        onDelete={vi.fn()}
        onTogglePin={vi.fn()}
        onToggleTheme={vi.fn()}
        updateNote={vi.fn()}
      />,
    )

    const source = screen.getByRole('textbox', { name: 'Markdown source' })
    await user.clear(source)
    await user.type(source, 'some text')
    await user.keyboard('{Control>}a{/Control}')
    await user.click(screen.getByRole('button', { name: 'Bold' }))

    expect(source).toHaveValue('**some text**')
    expect(screen.getByRole('strong')).toHaveTextContent('some text')

    await user.keyboard('{Control>}z{/Control}')
    expect(source).toHaveValue('some text')
  })

  it('saves the latest title and content after the debounce delay', async () => {
    const user = userEvent.setup()
    const updateNote = vi.fn()
    render(
      <NoteEditor
        note={sampleNotes[0]}
        theme="light"
        onBack={vi.fn()}
        onDelete={vi.fn()}
        onTogglePin={vi.fn()}
        onToggleTheme={vi.fn()}
        updateNote={updateNote}
      />,
    )

    await user.clear(screen.getByRole('textbox', { name: 'Note title' }))
    await user.type(screen.getByRole('textbox', { name: 'Note title' }), 'Updated title')
    await user.clear(screen.getByRole('textbox', { name: 'Markdown source' }))
    await user.type(screen.getByRole('textbox', { name: 'Markdown source' }), 'Updated content')

    await waitFor(
      () =>
        expect(updateNote).toHaveBeenCalledWith(sampleNotes[0].id, {
          title: 'Updated title',
          content: 'Updated content',
        }),
      { timeout: 2000 },
    )
  })
})

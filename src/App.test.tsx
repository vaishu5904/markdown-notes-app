import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import App from './App'
import { sampleNotes } from './data/notes'
import { useNoteStore } from './store/noteStore'
import { serializeNotesJson } from './utils/noteFiles'

beforeEach(() => {
  localStorage.clear()
  useNoteStore.setState({
    notes: sampleNotes,
    selectedNoteId: sampleNotes[0].id,
    theme: 'light',
  })
})

describe('App', () => {
  it('supports global shortcuts for new notes and search', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.keyboard('{Control>}k{/Control}')
    expect(screen.getByRole('searchbox', { name: 'Search notes' })).toHaveFocus()

    await user.keyboard('{Control>}n{/Control}')
    expect(screen.getByRole('textbox', { name: 'Note title' })).toHaveValue('')
    expect(screen.getByRole('region', { name: 'Notes' })).toHaveTextContent('6 notes')
  })

  it('restores notes from a JSON file import', async () => {
    const user = userEvent.setup()
    const importedNote = {
      id: 'imported-from-file',
      title: 'Recovered note',
      content: 'Recovered content',
      updatedAt: 'Yesterday',
      tags: [],
      pinned: false,
    }
    const file = new File(
      [serializeNotesJson([importedNote])],
      'papertrail-notes.json',
      { type: 'application/json' },
    )
    render(<App />)

    await user.upload(screen.getByLabelText('Import notes file'), file)

    expect(await screen.findByRole('textbox', { name: 'Note title' }))
      .toHaveValue('Recovered note')
    expect(screen.getByRole('status')).toHaveTextContent('1 note imported.')
    expect(useNoteStore.getState().notes).toHaveLength(sampleNotes.length + 1)
  })
})

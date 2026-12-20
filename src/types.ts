export interface Tag {
  id: string
  name: string
}

export interface Note {
  id: string
  title: string
  content: string
  updatedAt: string
  tags: Tag[]
  pinned: boolean
}

export type NoteChanges = Partial<
  Pick<Note, 'title' | 'content' | 'tags' | 'pinned'>
>

export type ThemePreference = 'light' | 'dark'

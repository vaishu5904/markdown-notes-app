import type { Note, Tag } from '../types'

const tags = {
  class: { id: 'class', name: 'Class' },
  ideas: { id: 'ideas', name: 'Ideas' },
  personal: { id: 'personal', name: 'Personal' },
  reading: { id: 'reading', name: 'Reading' },
} satisfies Record<string, Tag>

export const availableTags = Object.values(tags)

export const sampleNotes: Note[] = [
  {
    id: 'lecture-notes',
    title: 'The shape of a good lecture note',
    content:
      'A few things that help me stay focused in class:\n\n- Write down questions, not just answers\n- Leave room between topics to fill in later\n- Mark anything the professor repeats\n\nI want to try reviewing these the same day instead of waiting until the weekend.',
    updatedAt: 'Today',
    tags: [tags.class, tags.ideas],
    pinned: false,
  },
  {
    id: 'reading-list',
    title: 'Books to pick up this month',
    content:
      'A small reading list for the break:\n\n1. The Design of Everyday Things\n2. On Writing Well\n3. A book someone recommends without me asking for one',
    updatedAt: 'Yesterday',
    tags: [tags.reading],
    pinned: false,
  },
  {
    id: 'project-thoughts',
    title: 'Tiny ideas for the group project',
    content:
      'Keep the first version simple. We can make the home screen useful before adding settings and extra features.\n\nAsk the group what they actually want to use.',
    updatedAt: 'Mon',
    tags: [tags.class, tags.ideas],
    pinned: false,
  },
  {
    id: 'weekend',
    title: 'A slow Saturday',
    content:
      'Coffee, the farmers market, and absolutely no plans after lunch. Remember to bring the tote bag this time.',
    updatedAt: 'Sun',
    tags: [tags.personal],
    pinned: false,
  },
  {
    id: 'css-reminders',
    title: 'CSS things I keep forgetting',
    content:
      'A few reminders from this week:\n\n- `min-width: 0` helps grid children behave\n- Use `gap` instead of margins for layout spacing\n- Check the small screen before calling it done',
    updatedAt: 'Fri',
    tags: [tags.class],
    pinned: false,
  },
]

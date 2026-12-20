import { describe, expect, it } from 'vitest'
import { formatMarkdown } from './markdownFormatting'

describe('formatMarkdown', () => {
  it('wraps selected text and returns its updated selection range', () => {
    const formatted = formatMarkdown('hello world', 6, 11, 'bold')

    expect(formatted).toEqual({
      value: 'hello **world**',
      selectionStart: 8,
      selectionEnd: 13,
    })
  })

  it('formats each selected line as a numbered list', () => {
    const formatted = formatMarkdown('first\nsecond', 0, 12, 'numberedList')

    expect(formatted.value).toBe('1. first\n2. second')
  })

  it('inserts a Markdown table at the selection', () => {
    const formatted = formatMarkdown('', 0, 0, 'table')

    expect(formatted.value).toBe(
      '| Column 1 | Column 2 |\n| --- | --- |\n| Value | Value |',
    )
  })
})

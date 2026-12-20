export type MarkdownFormat =
  | 'bold'
  | 'italic'
  | 'underline'
  | 'strikethrough'
  | 'heading1'
  | 'heading2'
  | 'bulletList'
  | 'numberedList'
  | 'link'
  | 'inlineCode'
  | 'codeBlock'
  | 'table'

export interface FormattedText {
  value: string
  selectionStart: number
  selectionEnd: number
}

function wrapSelection(
  value: string,
  start: number,
  end: number,
  before: string,
  after: string,
  placeholder = 'text',
): FormattedText {
  const selectedText = value.slice(start, end) || placeholder
  const formatted = `${before}${selectedText}${after}`

  return {
    value: `${value.slice(0, start)}${formatted}${value.slice(end)}`,
    selectionStart: start + before.length,
    selectionEnd: start + before.length + selectedText.length,
  }
}

function formatLines(
  value: string,
  start: number,
  end: number,
  format: 'heading1' | 'heading2' | 'bulletList' | 'numberedList',
): FormattedText {
  const lineStart = value.lastIndexOf('\n', start - 1) + 1
  const nextLineBreak = value.indexOf('\n', end)
  const lineEnd = nextLineBreak === -1 ? value.length : nextLineBreak
  const lines = value.slice(lineStart, lineEnd).split('\n')
  const formattedLines = lines.map((line, index) => {
    const withoutPrefix = line.replace(/^(#{1,6}\s+|[-*+]\s+|\d+\.\s+)/, '')

    if (format === 'heading1') return `# ${withoutPrefix}`
    if (format === 'heading2') return `## ${withoutPrefix}`
    if (format === 'numberedList') return `${index + 1}. ${withoutPrefix}`
    return `- ${withoutPrefix}`
  })
  const formattedText = formattedLines.join('\n')

  return {
    value: `${value.slice(0, lineStart)}${formattedText}${value.slice(lineEnd)}`,
    selectionStart: lineStart,
    selectionEnd: lineStart + formattedText.length,
  }
}

export function formatMarkdown(
  value: string,
  selectionStart: number,
  selectionEnd: number,
  format: MarkdownFormat,
): FormattedText {
  const start = Math.max(0, Math.min(selectionStart, value.length))
  const end = Math.max(start, Math.min(selectionEnd, value.length))

  switch (format) {
    case 'bold':
      return wrapSelection(value, start, end, '**', '**')
    case 'italic':
      return wrapSelection(value, start, end, '*', '*')
    case 'underline':
      return wrapSelection(value, start, end, '<u>', '</u>')
    case 'strikethrough':
      return wrapSelection(value, start, end, '~~', '~~')
    case 'heading1':
    case 'heading2':
    case 'bulletList':
    case 'numberedList':
      return formatLines(value, start, end, format)
    case 'link':
      return wrapSelection(value, start, end, '[', '](https://)', 'link text')
    case 'inlineCode':
      return wrapSelection(value, start, end, '`', '`')
    case 'codeBlock':
      return wrapSelection(value, start, end, '```\n', '\n```', 'code')
    case 'table': {
      const before = start > 0 && value[start - 1] !== '\n' ? '\n' : ''
      const after = end < value.length && value[end] !== '\n' ? '\n' : ''
      const table = '| Column 1 | Column 2 |\n| --- | --- |\n| Value | Value |'
      const insertion = `${before}${table}${after}`
      const nextValue = `${value.slice(0, start)}${insertion}${value.slice(end)}`

      return {
        value: nextValue,
        selectionStart: start + before.length,
        selectionEnd: start + before.length + table.length,
      }
    }
  }
}

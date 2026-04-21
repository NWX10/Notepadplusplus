interface DocNode {
  type: string
  attrs?: Record<string, unknown>
  content?: DocNode[]
  text?: string
  marks?: { type: string; attrs?: Record<string, unknown> }[]
}

function paragraph(text: string): DocNode {
  if (!text) return { type: 'paragraph' }
  return { type: 'paragraph', content: [{ type: 'text', text }] }
}

function heading(level: number, text: string): DocNode {
  return {
    type: 'heading',
    attrs: { level },
    content: text ? [{ type: 'text', text }] : []
  }
}

export function markdownToDoc(md: string): DocNode {
  const lines = md.replace(/\r\n?/g, '\n').split('\n')
  const blocks: DocNode[] = []
  let i = 0
  while (i < lines.length) {
    const raw = lines[i]
    const line = raw.trimEnd()

    // headings
    const h = /^(#{1,6})\s+(.*)$/.exec(line)
    if (h) {
      blocks.push(heading(h[1].length, h[2].trim()))
      i++
      continue
    }

    // horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(line.trim())) {
      blocks.push({ type: 'horizontalRule' })
      i++
      continue
    }

    // code fence
    if (line.startsWith('```')) {
      const lang = line.slice(3).trim()
      i++
      const codeLines: string[] = []
      while (i < lines.length && !lines[i].startsWith('```')) {
        codeLines.push(lines[i])
        i++
      }
      i++
      blocks.push({
        type: 'codeBlock',
        attrs: lang ? { language: lang } : undefined,
        content: [{ type: 'text', text: codeLines.join('\n') }]
      })
      continue
    }

    // blockquote
    if (line.startsWith('>')) {
      const buf: string[] = []
      while (i < lines.length && lines[i].startsWith('>')) {
        buf.push(lines[i].replace(/^>\s?/, ''))
        i++
      }
      blocks.push({
        type: 'blockquote',
        content: [paragraph(buf.join(' ').trim())]
      })
      continue
    }

    // bullet list
    if (/^[-*+]\s+/.test(line)) {
      const items: DocNode[] = []
      while (i < lines.length && /^[-*+]\s+/.test(lines[i])) {
        const text = lines[i].replace(/^[-*+]\s+/, '')
        items.push({ type: 'listItem', content: [paragraph(text)] })
        i++
      }
      blocks.push({ type: 'bulletList', content: items })
      continue
    }

    // numbered list
    if (/^\d+\.\s+/.test(line)) {
      const items: DocNode[] = []
      while (i < lines.length && /^\d+\.\s+/.test(lines[i])) {
        const text = lines[i].replace(/^\d+\.\s+/, '')
        items.push({ type: 'listItem', content: [paragraph(text)] })
        i++
      }
      blocks.push({ type: 'orderedList', content: items })
      continue
    }

    // empty line
    if (line === '') {
      i++
      continue
    }

    // paragraph (collect multi-line)
    const buf: string[] = [line]
    i++
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^(#{1,6}\s+|>|-{3,}|\*{3,}|_{3,}|```|[-*+]\s+|\d+\.\s+)/.test(lines[i])
    ) {
      buf.push(lines[i])
      i++
    }
    blocks.push(paragraph(buf.join(' ').trim()))
  }
  return { type: 'doc', content: blocks.length ? blocks : [{ type: 'paragraph' }] }
}

export function plainTextToDoc(text: string): DocNode {
  const paragraphs = text
    .replace(/\r\n?/g, '\n')
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0)
  if (!paragraphs.length) return { type: 'doc', content: [{ type: 'paragraph' }] }
  return {
    type: 'doc',
    content: paragraphs.map((p) => paragraph(p))
  }
}

export function htmlToDoc(html: string): DocNode {
  const stripped = html
    .replace(/<head[\s\S]*?<\/head>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<\/?(html|body|div|section|article)[^>]*>/gi, '')
    .replace(/<br\s*\/?>(\s*)/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
  return plainTextToDoc(stripped)
}

export function fileToDoc(content: string, format: 'md' | 'txt' | 'html'): DocNode {
  if (format === 'md') return markdownToDoc(content)
  if (format === 'html') return htmlToDoc(content)
  return plainTextToDoc(content)
}

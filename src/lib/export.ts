import type { Editor } from '@tiptap/react'

export type ExportFormat = 'md' | 'txt' | 'html'

interface NodeJsonAttrs {
  level?: number
  language?: string
  href?: string
  src?: string
  alt?: string
  ordered?: boolean
  textAlign?: string
}

interface NodeJson {
  type: string
  attrs?: NodeJsonAttrs
  content?: NodeJson[]
  text?: string
  marks?: { type: string; attrs?: { href?: string; color?: string } }[]
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function inlineToMarkdown(node: NodeJson): string {
  if (node.type === 'text' && typeof node.text === 'string') {
    const text = node.text
    const marks = node.marks ?? []
    let pre = ''
    let post = ''
    for (const m of marks) {
      if (m.type === 'bold') {
        pre = `**${pre}`
        post = `${post}**`
      } else if (m.type === 'italic') {
        pre = `*${pre}`
        post = `${post}*`
      } else if (m.type === 'code') {
        pre = '`' + pre
        post = post + '`'
      } else if (m.type === 'strike') {
        pre = `~~${pre}`
        post = `${post}~~`
      } else if (m.type === 'underline') {
        pre = `<u>${pre}`
        post = `${post}</u>`
      } else if (m.type === 'link' && m.attrs?.href) {
        return `[${pre}${text}${post}](${m.attrs.href})`
      }
    }
    return `${pre}${text}${post}`
  }
  if (node.type === 'hardBreak') return '  \n'
  if (node.type === 'image' && node.attrs?.src) {
    return `![${node.attrs.alt ?? ''}](${node.attrs.src})`
  }
  return (node.content ?? []).map(inlineToMarkdown).join('')
}

function inlineToHtml(node: NodeJson): string {
  if (node.type === 'text' && typeof node.text === 'string') {
    let html = escapeHtml(node.text)
    const marks = node.marks ?? []
    for (const m of marks) {
      if (m.type === 'bold') html = `<strong>${html}</strong>`
      else if (m.type === 'italic') html = `<em>${html}</em>`
      else if (m.type === 'underline') html = `<u>${html}</u>`
      else if (m.type === 'strike') html = `<s>${html}</s>`
      else if (m.type === 'code') html = `<code>${html}</code>`
      else if (m.type === 'link' && m.attrs?.href) {
        html = `<a href="${escapeHtml(m.attrs.href)}">${html}</a>`
      }
    }
    return html
  }
  if (node.type === 'hardBreak') return '<br/>'
  if (node.type === 'image' && node.attrs?.src) {
    return `<img src="${escapeHtml(node.attrs.src)}" alt="${escapeHtml(node.attrs.alt ?? '')}" />`
  }
  return (node.content ?? []).map(inlineToHtml).join('')
}

function blockToMarkdown(node: NodeJson): string {
  switch (node.type) {
    case 'heading': {
      const level = Math.min(6, Math.max(1, node.attrs?.level ?? 1))
      const inner = (node.content ?? []).map(inlineToMarkdown).join('')
      return `${'#'.repeat(level)} ${inner}\n\n`
    }
    case 'paragraph': {
      const inner = (node.content ?? []).map(inlineToMarkdown).join('')
      return `${inner}\n\n`
    }
    case 'blockquote': {
      const inner = (node.content ?? []).map(blockToMarkdown).join('').trimEnd()
      return inner
        .split('\n')
        .map((l) => `> ${l}`)
        .join('\n') + '\n\n'
    }
    case 'codeBlock': {
      const inner = (node.content ?? []).map((c) => c.text ?? '').join('')
      const lang = node.attrs?.language ?? ''
      return '```' + lang + '\n' + inner + '\n```\n\n'
    }
    case 'bulletList': {
      const items = (node.content ?? []).map((li) => {
        const inner = (li.content ?? []).map(blockToMarkdown).join('').trimEnd()
        return inner
          .split('\n')
          .map((line, i) => (i === 0 ? `- ${line}` : `  ${line}`))
          .join('\n')
      })
      return items.join('\n') + '\n\n'
    }
    case 'orderedList': {
      const items = (node.content ?? []).map((li, idx) => {
        const inner = (li.content ?? []).map(blockToMarkdown).join('').trimEnd()
        return inner
          .split('\n')
          .map((line, i) => (i === 0 ? `${idx + 1}. ${line}` : `   ${line}`))
          .join('\n')
      })
      return items.join('\n') + '\n\n'
    }
    case 'taskList': {
      const items = (node.content ?? []).map((li) => {
        const checked = (li as NodeJson & { attrs?: { checked?: boolean } }).attrs?.checked
        const inner = (li.content ?? []).map(blockToMarkdown).join('').trimEnd()
        return `- [${checked ? 'x' : ' '}] ${inner.replace(/\n/g, ' ')}`
      })
      return items.join('\n') + '\n\n'
    }
    case 'horizontalRule':
      return '---\n\n'
    case 'image':
      return `![${node.attrs?.alt ?? ''}](${node.attrs?.src ?? ''})\n\n`
    case 'inlineSketch':
      return '<!-- inline sketch (omitted) -->\n\n'
    default:
      return (node.content ?? []).map(blockToMarkdown).join('')
  }
}

function blockToHtml(node: NodeJson): string {
  switch (node.type) {
    case 'heading': {
      const lvl = Math.min(6, Math.max(1, node.attrs?.level ?? 1))
      const inner = (node.content ?? []).map(inlineToHtml).join('')
      const align = node.attrs?.textAlign ? ` style="text-align:${node.attrs.textAlign}"` : ''
      return `<h${lvl}${align}>${inner}</h${lvl}>`
    }
    case 'paragraph': {
      const inner = (node.content ?? []).map(inlineToHtml).join('')
      const align = node.attrs?.textAlign ? ` style="text-align:${node.attrs.textAlign}"` : ''
      return `<p${align}>${inner}</p>`
    }
    case 'blockquote': {
      const inner = (node.content ?? []).map(blockToHtml).join('')
      return `<blockquote>${inner}</blockquote>`
    }
    case 'codeBlock': {
      const inner = (node.content ?? []).map((c) => escapeHtml(c.text ?? '')).join('')
      return `<pre><code>${inner}</code></pre>`
    }
    case 'bulletList': {
      const items = (node.content ?? []).map((li) => {
        const inner = (li.content ?? []).map(blockToHtml).join('')
        return `<li>${inner}</li>`
      })
      return `<ul>${items.join('')}</ul>`
    }
    case 'orderedList': {
      const items = (node.content ?? []).map((li) => {
        const inner = (li.content ?? []).map(blockToHtml).join('')
        return `<li>${inner}</li>`
      })
      return `<ol>${items.join('')}</ol>`
    }
    case 'taskList': {
      const items = (node.content ?? []).map((li) => {
        const checked = (li as NodeJson & { attrs?: { checked?: boolean } }).attrs?.checked
        const inner = (li.content ?? []).map(blockToHtml).join('')
        return `<li><input type="checkbox" disabled${checked ? ' checked' : ''}/> ${inner}</li>`
      })
      return `<ul class="task-list">${items.join('')}</ul>`
    }
    case 'horizontalRule':
      return '<hr/>'
    case 'image':
      return `<img src="${escapeHtml(node.attrs?.src ?? '')}" alt="${escapeHtml(node.attrs?.alt ?? '')}" />`
    case 'inlineSketch':
      return '<!-- inline sketch (omitted) -->'
    default:
      return (node.content ?? []).map(blockToHtml).join('')
  }
}

export function editorToMarkdown(editor: Editor): string {
  const json = editor.getJSON() as NodeJson
  return (json.content ?? []).map(blockToMarkdown).join('').trimEnd() + '\n'
}

export function editorToPlainText(editor: Editor): string {
  return editor.getText({ blockSeparator: '\n\n' })
}

export function editorToHtml(editor: Editor, title?: string): string {
  const json = editor.getJSON() as NodeJson
  const body = (json.content ?? []).map(blockToHtml).join('\n')
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>${escapeHtml(title ?? 'Script')}</title>
<style>
body { font-family: -apple-system, system-ui, sans-serif; max-width: 760px; margin: 40px auto; line-height: 1.65; color: #1a1a22; padding: 0 20px; }
h1, h2, h3 { line-height: 1.2; }
blockquote { border-left: 3px solid #a78bfa; padding: 0.4rem 1rem; color: #555; background: #f5f3ff; }
code { background: #f1f1f5; padding: 0.1em 0.4em; border-radius: 4px; font-family: ui-monospace, monospace; }
pre { background: #f6f6f9; padding: 14px; border-radius: 8px; overflow-x: auto; }
img { max-width: 100%; border-radius: 8px; }
.task-list { list-style: none; padding-left: 0; }
.task-list li { display: flex; gap: 0.5rem; align-items: baseline; }
</style>
</head>
<body>
${title ? `<h1>${escapeHtml(title)}</h1>` : ''}
${body}
</body>
</html>
`
}

export function editorToFormat(editor: Editor, format: ExportFormat, title?: string): string {
  if (format === 'md') return editorToMarkdown(editor)
  if (format === 'html') return editorToHtml(editor, title)
  return editorToPlainText(editor)
}

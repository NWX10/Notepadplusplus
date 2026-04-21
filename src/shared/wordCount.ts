/**
 * Word counting that respects ProseMirror/Tiptap document structure.
 *
 * Tiptap stores text nodes with different marks (bold, italic, color, etc.)
 * as separate child text nodes inside the same block.
 * Joining all text with a space across the whole document would inflate the count
 * because "**hel**lo" (one word) becomes two text nodes "hel" and "lo".
 *
 * This walker concatenates text within each block (paragraph, heading, list-item,
 * blockquote, code-block, task-item, etc.) WITHOUT separators, then inserts a
 * space between blocks before splitting on whitespace. The result matches what
 * a human would count when reading the rendered document.
 */

const BLOCK_NODE_TYPES = new Set([
  'paragraph',
  'heading',
  'codeBlock',
  'code_block',
  'blockquote',
  'listItem',
  'list_item',
  'taskItem',
  'task_item',
  'tableCell',
  'table_cell',
  'tableHeader',
  'table_header'
])

interface PMNode {
  type?: string
  text?: string
  content?: unknown[]
  attrs?: Record<string, unknown>
}

function flattenBlock(node: PMNode, out: string[]): void {
  let current = ''
  const collect = (n: PMNode): void => {
    if (!n || typeof n !== 'object') return
    if (typeof n.text === 'string') {
      current += n.text
      return
    }
    if (n.type === 'hardBreak' || n.type === 'hard_break') {
      current += ' '
      return
    }
    if (Array.isArray(n.content)) {
      for (const child of n.content as PMNode[]) {
        if (child && typeof child === 'object' && BLOCK_NODE_TYPES.has(child.type ?? '')) {
          if (current.trim()) {
            out.push(current.trim())
            current = ''
          }
          flattenBlock(child, out)
        } else {
          collect(child)
        }
      }
    }
  }
  collect(node)
  if (current.trim()) out.push(current.trim())
}

export function plainTextWordCount(content: unknown): number {
  if (!content) return 0
  const blocks: string[] = []
  flattenBlock(content as PMNode, blocks)
  if (blocks.length === 0) return 0
  let total = 0
  for (const block of blocks) {
    const matches = block.match(/[\p{L}\p{N}]+(?:[''\-_][\p{L}\p{N}]+)*/gu)
    if (matches) total += matches.length
  }
  return total
}

export function plainTextCharCount(content: unknown): number {
  if (!content) return 0
  const blocks: string[] = []
  flattenBlock(content as PMNode, blocks)
  return blocks.join(' ').length
}

import { Plugin, PluginKey } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'
import type { Node as PMNode } from '@tiptap/pm/model'

export interface GrammarRange {
  from: number
  to: number
  message: string
  category?: string
}

export const grammarPluginKey = new PluginKey<DecorationSet>('grammar-decorations')

function classFor(category?: string): string {
  if (category === 'TYPOS' || category === 'GRAMMAR' || category === 'misspelling') return 'grammar-error'
  return 'grammar-style'
}

export function makeGrammarPlugin(): Plugin<DecorationSet> {
  return new Plugin<DecorationSet>({
    key: grammarPluginKey,
    state: {
      init() {
        return DecorationSet.empty
      },
      apply(tr, value) {
        const meta = tr.getMeta(grammarPluginKey) as
          | { type: 'set'; ranges: GrammarRange[] }
          | { type: 'clear' }
          | undefined
        if (meta?.type === 'set') {
          const decos = meta.ranges
            .map((r) => {
              if (r.from < 0 || r.to <= r.from || r.to > tr.doc.content.size) return null
              return Decoration.inline(
                r.from,
                r.to,
                {
                  class: classFor(r.category),
                  'data-grammar-message': r.message
                },
                { inclusiveStart: false, inclusiveEnd: false }
              )
            })
            .filter((d): d is Decoration => d !== null)
          return DecorationSet.create(tr.doc, decos)
        }
        if (meta?.type === 'clear') return DecorationSet.empty
        return value.map(tr.mapping, tr.doc)
      }
    },
    props: {
      decorations(state) {
        return this.getState(state)
      }
    }
  })
}

export function plainTextWithMap(doc: PMNode): { text: string; map: number[] } {
  let text = ''
  const map: number[] = []
  doc.descendants((node, pos) => {
    if (node.isText && node.text) {
      for (let i = 0; i < node.text.length; i++) {
        map.push(pos + i)
        text += node.text[i]
      }
      return false
    }
    if (node.type.isBlock && text.length > 0 && !text.endsWith('\n')) {
      map.push(pos)
      text += '\n'
    }
    return true
  })
  return { text, map }
}

export function offsetsToRanges(
  matches: { offset: number; length: number; message: string; rule?: { category?: { id: string } } }[],
  map: number[]
): GrammarRange[] {
  const ranges: GrammarRange[] = []
  for (const m of matches) {
    const start = map[m.offset]
    const end = map[m.offset + m.length - 1]
    if (start === undefined || end === undefined) continue
    ranges.push({
      from: start,
      to: end + 1,
      message: m.message,
      category: m.rule?.category?.id
    })
  }
  return ranges
}

import { Extension } from '@tiptap/core'
import { Plugin, PluginKey } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'

export interface SearchOptions {
  query: string
  caseSensitive: boolean
  wholeWord: boolean
  activeIndex: number
}

const initial: SearchOptions = {
  query: '',
  caseSensitive: false,
  wholeWord: false,
  activeIndex: 0
}

export interface SearchPluginState {
  options: SearchOptions
  decorations: DecorationSet
  matches: { from: number; to: number }[]
}

export const searchKey = new PluginKey<SearchPluginState>('search-highlight')

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function findMatches(doc: import('@tiptap/pm/model').Node, opts: SearchOptions): { from: number; to: number }[] {
  if (!opts.query) return []
  const flags = opts.caseSensitive ? 'g' : 'gi'
  const escaped = escapeRegExp(opts.query)
  const pattern = opts.wholeWord ? `\\b${escaped}\\b` : escaped
  let regex: RegExp
  try {
    regex = new RegExp(pattern, flags)
  } catch {
    return []
  }
  const matches: { from: number; to: number }[] = []
  doc.descendants((node, pos) => {
    if (!node.isText || !node.text) return
    let m: RegExpExecArray | null
    while ((m = regex.exec(node.text))) {
      matches.push({ from: pos + m.index, to: pos + m.index + m[0].length })
      if (m.index === regex.lastIndex) regex.lastIndex++
    }
  })
  return matches
}

function buildDecorations(
  doc: import('@tiptap/pm/model').Node,
  opts: SearchOptions
): { decorations: DecorationSet; matches: { from: number; to: number }[] } {
  const matches = findMatches(doc, opts)
  const decos: Decoration[] = matches.map((m, i) =>
    Decoration.inline(m.from, m.to, {
      class: i === opts.activeIndex ? 'search-match active' : 'search-match'
    })
  )
  return { decorations: DecorationSet.create(doc, decos), matches }
}

export interface SearchAPI {
  setQuery(opts: Partial<SearchOptions>): void
  clear(): void
  next(): void
  prev(): void
  matches(): { from: number; to: number }[]
  active(): { from: number; to: number } | null
  count(): { active: number; total: number }
}

export const SearchHighlight = Extension.create<{ onUpdate?(api: SearchAPI): void }>({
  name: 'searchHighlight',

  addOptions() {
    return {}
  },

  addProseMirrorPlugins() {
    const onUpdate = this.options.onUpdate
    return [
      new Plugin<SearchPluginState>({
        key: searchKey,
        state: {
          init: (_config, instance) => ({
            options: { ...initial },
            ...buildDecorations(instance.doc, initial)
          }),
          apply(tr, value, _oldState, newState) {
            const meta = tr.getMeta(searchKey) as Partial<SearchOptions> | undefined
            if (meta) {
              const options = { ...value.options, ...meta }
              const { decorations, matches } = buildDecorations(newState.doc, options)
              return { options, decorations, matches }
            }
            if (tr.docChanged) {
              const { decorations, matches } = buildDecorations(newState.doc, value.options)
              return { options: value.options, decorations, matches }
            }
            return value
          }
        },
        props: {
          decorations(state) {
            return this.getState(state)?.decorations ?? null
          }
        },
        view(view) {
          const api: SearchAPI = {
            setQuery(opts) {
              const tr = view.state.tr.setMeta(searchKey, opts)
              view.dispatch(tr)
            },
            clear() {
              const tr = view.state.tr.setMeta(searchKey, { query: '', activeIndex: 0 })
              view.dispatch(tr)
            },
            matches() {
              return searchKey.getState(view.state)?.matches ?? []
            },
            active() {
              const s = searchKey.getState(view.state)
              if (!s) return null
              return s.matches[s.options.activeIndex] ?? null
            },
            count() {
              const s = searchKey.getState(view.state)
              if (!s) return { active: 0, total: 0 }
              return {
                active: s.matches.length === 0 ? 0 : s.options.activeIndex + 1,
                total: s.matches.length
              }
            },
            next() {
              const s = searchKey.getState(view.state)
              if (!s || !s.matches.length) return
              const next = (s.options.activeIndex + 1) % s.matches.length
              const tr = view.state.tr.setMeta(searchKey, { activeIndex: next })
              view.dispatch(tr)
              const target = s.matches[next]
              if (target) view.dispatch(view.state.tr.scrollIntoView())
            },
            prev() {
              const s = searchKey.getState(view.state)
              if (!s || !s.matches.length) return
              const prev = (s.options.activeIndex - 1 + s.matches.length) % s.matches.length
              const tr = view.state.tr.setMeta(searchKey, { activeIndex: prev })
              view.dispatch(tr)
            }
          }
          onUpdate?.(api)
          return {}
        }
      })
    ]
  }
})

export function getSearchAPI(view: import('@tiptap/pm/view').EditorView): SearchAPI {
  return {
    setQuery(opts) {
      view.dispatch(view.state.tr.setMeta(searchKey, opts))
    },
    clear() {
      view.dispatch(view.state.tr.setMeta(searchKey, { query: '', activeIndex: 0 }))
    },
    matches() {
      return searchKey.getState(view.state)?.matches ?? []
    },
    active() {
      const s = searchKey.getState(view.state)
      if (!s) return null
      return s.matches[s.options.activeIndex] ?? null
    },
    count() {
      const s = searchKey.getState(view.state)
      if (!s) return { active: 0, total: 0 }
      return {
        active: s.matches.length === 0 ? 0 : s.options.activeIndex + 1,
        total: s.matches.length
      }
    },
    next() {
      const s = searchKey.getState(view.state)
      if (!s || !s.matches.length) return
      const next = (s.options.activeIndex + 1) % s.matches.length
      view.dispatch(view.state.tr.setMeta(searchKey, { activeIndex: next }))
    },
    prev() {
      const s = searchKey.getState(view.state)
      if (!s || !s.matches.length) return
      const prev = (s.options.activeIndex - 1 + s.matches.length) % s.matches.length
      view.dispatch(view.state.tr.setMeta(searchKey, { activeIndex: prev }))
    }
  }
}

export function replaceSearchAt(
  editor: import('@tiptap/react').Editor,
  match: { from: number; to: number },
  replacement: string
): void {
  editor
    .chain()
    .focus()
    .insertContentAt({ from: match.from, to: match.to }, replacement)
    .run()
}

export function replaceAllInSearch(
  editor: import('@tiptap/react').Editor,
  matches: { from: number; to: number }[],
  replacement: string
): number {
  if (!matches.length) return 0
  const sorted = [...matches].sort((a, b) => b.from - a.from)
  let count = 0
  editor
    .chain()
    .focus()
    .command(({ tr }) => {
      for (const m of sorted) {
        tr.replaceWith(m.from, m.to, editor.schema.text(replacement))
        count++
      }
      return true
    })
    .run()
  return count
}

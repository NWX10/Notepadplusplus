import { useEffect, useMemo, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ChevronDown,
  ChevronUp,
  Replace,
  Search,
  X,
  CaseSensitive,
  WholeWord
} from 'lucide-react'
import type { Editor } from '@tiptap/react'
import { cn } from '@/lib/cn'
import { getSearchAPI, replaceAllInSearch, replaceSearchAt, searchKey } from './extensions/SearchHighlight'

interface FindReplacePanelProps {
  editor: Editor | null
  open: boolean
  mode: 'find' | 'replace'
  onClose(): void
}

export function FindReplacePanel({ editor, open, mode, onClose }: FindReplacePanelProps) {
  const [query, setQuery] = useState('')
  const [replacement, setReplacement] = useState('')
  const [caseSensitive, setCaseSensitive] = useState(false)
  const [wholeWord, setWholeWord] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const [tick, setTick] = useState(0)
  const queryRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    if (!editor) return
    if (open) {
      const sel = editor.state.doc.textBetween(editor.state.selection.from, editor.state.selection.to)
      if (sel && sel.length > 0 && sel.length < 200) setQuery(sel)
      setTimeout(() => queryRef.current?.focus(), 30)
    } else {
      getSearchAPI(editor.view).clear()
    }
  }, [open, editor])

  useEffect(() => {
    if (!editor || !open) return
    getSearchAPI(editor.view).setQuery({ query, caseSensitive, wholeWord, activeIndex })
    setTick((t) => t + 1)
  }, [editor, open, query, caseSensitive, wholeWord, activeIndex])

  useEffect(() => {
    if (!editor || !open) return
    function handler(): void {
      setTick((t) => t + 1)
    }
    editor.on('update', handler)
    editor.on('selectionUpdate', handler)
    return () => {
      editor.off('update', handler)
      editor.off('selectionUpdate', handler)
    }
  }, [editor, open])

  const searchState = useMemo(() => {
    if (!editor || !open) return { active: 0, total: 0 }
    return getSearchAPI(editor.view).count()
    // tick is intentionally tracked so we re-read after dispatches and editor updates
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor, open, query, caseSensitive, wholeWord, activeIndex, tick])

  function next() {
    if (!editor) return
    const matches = searchKey.getState(editor.view.state)?.matches ?? []
    if (!matches.length) return
    setActiveIndex((idx) => (idx + 1) % matches.length)
  }
  function prev() {
    if (!editor) return
    const matches = searchKey.getState(editor.view.state)?.matches ?? []
    if (!matches.length) return
    setActiveIndex((idx) => (idx - 1 + matches.length) % matches.length)
  }
  function replaceCurrent() {
    if (!editor) return
    const matches = searchKey.getState(editor.view.state)?.matches ?? []
    const target = matches[activeIndex]
    if (!target) return
    replaceSearchAt(editor, target, replacement)
  }
  function replaceAll() {
    if (!editor) return
    const matches = searchKey.getState(editor.view.state)?.matches ?? []
    if (!matches.length) return
    replaceAllInSearch(editor, matches, replacement)
    setActiveIndex(0)
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ type: 'spring', stiffness: 360, damping: 28 }}
          className="absolute top-3 right-3 z-30 glass rounded-xl shadow-soft p-2.5 w-[400px]"
        >
          <div className="flex items-center gap-1.5">
            <Search size={14} className="text-text-dim ml-1" />
            <input
              ref={queryRef}
              value={query}
              aria-label="Find in script"
              onChange={(e) => {
                setQuery(e.target.value)
                setActiveIndex(0)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  if (e.shiftKey) prev()
                  else next()
                }
                if (e.key === 'Escape') {
                  e.preventDefault()
                  onClose()
                }
              }}
              placeholder="Find in script…"
              className="flex-1 bg-transparent text-sm outline-none placeholder:text-text-mute focus-visible:ring-2 focus-visible:ring-accent/50 rounded"
            />
            <span className="text-[11px] text-text-mute tabular-nums whitespace-nowrap min-w-[64px] text-right">
              {searchState.total === 0 && query
                ? 'no matches'
                : searchState.total > 0
                  ? `${searchState.active} / ${searchState.total}`
                  : ''}
            </span>
            <button
              onClick={() => setCaseSensitive((v) => !v)}
              title="Match case (Aa)"
              aria-label="Match case"
              className={cn(
                'h-7 w-7 rounded flex items-center justify-center focus-visible:ring-2 focus-visible:ring-accent/50 outline-none',
                caseSensitive ? 'bg-accent/20 text-accent' : 'text-text-dim hover:bg-surface-2'
              )}
            >
              <CaseSensitive size={13} />
            </button>
            <button
              onClick={() => setWholeWord((v) => !v)}
              title="Whole word"
              aria-label="Whole word"
              className={cn(
                'h-7 w-7 rounded flex items-center justify-center focus-visible:ring-2 focus-visible:ring-accent/50 outline-none',
                wholeWord ? 'bg-accent/20 text-accent' : 'text-text-dim hover:bg-surface-2'
              )}
            >
              <WholeWord size={13} />
            </button>
            <button
              onClick={prev}
              title="Previous (Shift+Enter)"
              aria-label="Find previous"
              className="h-7 w-7 rounded flex items-center justify-center text-text-dim hover:bg-surface-2 focus-visible:ring-2 focus-visible:ring-accent/50 outline-none"
            >
              <ChevronUp size={14} />
            </button>
            <button
              onClick={next}
              title="Next (Enter)"
              aria-label="Find next"
              className="h-7 w-7 rounded flex items-center justify-center text-text-dim hover:bg-surface-2 focus-visible:ring-2 focus-visible:ring-accent/50 outline-none"
            >
              <ChevronDown size={14} />
            </button>
            <button
              onClick={onClose}
              title="Close (Esc)"
              aria-label="Close find panel"
              className="h-7 w-7 rounded flex items-center justify-center text-text-dim hover:bg-surface-2 focus-visible:ring-2 focus-visible:ring-accent/50 outline-none"
            >
              <X size={14} />
            </button>
          </div>
          {mode === 'replace' && (
            <div className="mt-2 flex items-center gap-1.5">
              <Replace size={14} className="text-text-dim ml-1" />
              <input
                value={replacement}
                aria-label="Replace with"
                onChange={(e) => setReplacement(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    replaceCurrent()
                  }
                  if (e.key === 'Escape') onClose()
                }}
                placeholder="Replace with…"
                className="flex-1 bg-transparent text-sm outline-none placeholder:text-text-mute focus-visible:ring-2 focus-visible:ring-accent/50 rounded"
              />
              <button
                onClick={replaceCurrent}
                disabled={searchState.total === 0}
                className="h-7 px-2.5 text-xs rounded bg-surface-2 hover:bg-surface-3 disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-accent/50 outline-none"
              >
                Replace
              </button>
              <button
                onClick={replaceAll}
                disabled={searchState.total === 0}
                className="h-7 px-2.5 text-xs rounded bg-accent/20 text-accent hover:bg-accent/30 disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-accent/50 outline-none"
              >
                All
              </button>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  )
}

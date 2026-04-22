import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import * as Dialog from '@radix-ui/react-dialog'
import { Search } from 'lucide-react'
import { cn } from '@/lib/cn'
import { toast } from '@/store/toasts'

export interface PaletteItem {
  id: string
  label: string
  description?: string
  shortcut?: string
  icon?: ReactNode
  group?: string
  keywords?: string
  perform(): void | Promise<void>
}

interface CommandPaletteProps {
  open: boolean
  onClose(): void
  items: PaletteItem[]
  placeholder?: string
  emptyMessage?: string
  width?: number
}

function score(item: PaletteItem, query: string): number {
  if (!query.trim()) return 1
  const q = query.toLowerCase()
  const hay = (item.label + ' ' + (item.description ?? '') + ' ' + (item.keywords ?? '')).toLowerCase()
  if (hay.includes(q)) {
    let s = 1
    if (item.label.toLowerCase().startsWith(q)) s += 5
    else if (item.label.toLowerCase().includes(q)) s += 2
    return s
  }
  let qi = 0
  for (const ch of hay) {
    if (qi >= q.length) break
    if (ch === q[qi]) qi++
  }
  return qi === q.length ? 0.4 : 0
}

export function CommandPalette({
  open,
  onClose,
  items,
  placeholder = 'Type a command…',
  emptyMessage = 'No matches.',
  width = 580
}: CommandPaletteProps) {
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const listRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (open) {
      setQuery('')
      setActive(0)
      setTimeout(() => inputRef.current?.focus(), 30)
    }
  }, [open])

  const filtered = useMemo(() => {
    return items
      .map((it) => ({ it, s: score(it, query) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .map((x) => x.it)
  }, [items, query])

  const grouped = useMemo(() => {
    const map = new Map<string, PaletteItem[]>()
    for (const it of filtered) {
      const g = it.group ?? 'General'
      if (!map.has(g)) map.set(g, [])
      map.get(g)!.push(it)
    }
    return Array.from(map.entries())
  }, [filtered])

  useEffect(() => {
    if (active >= filtered.length) setActive(0)
  }, [filtered, active])

  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>(`[data-idx="${active}"]`)
    el?.scrollIntoView({ block: 'nearest' })
  }, [active])

  function onKey(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((i) => Math.min(filtered.length - 1, i + 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => Math.max(0, i - 1))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const item = filtered[active]
      if (item) {
        onClose()
        runItem(item)
      }
    } else if (e.key === 'Escape') {
      e.preventDefault()
      onClose()
    }
  }

  function runItem(item: PaletteItem): void {
    try {
      const result = item.perform()
      if (result && typeof (result as Promise<void>).catch === 'function') {
        ;(result as Promise<void>).catch((err) => {
          const message = err instanceof Error ? err.message : 'Action failed'
          toast.error(item.label, message)
        })
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Action failed'
      toast.error(item.label, message)
    }
  }

  let runningIndex = 0
  return (
    <Dialog.Root open={open} onOpenChange={(v) => !v && onClose()}>
      <AnimatePresence>
        {open && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.14 }}
                className="fixed inset-0 z-[55] bg-bg-deep/65 backdrop-blur-sm"
              />
            </Dialog.Overlay>
            <Dialog.Content asChild forceMount>
              <motion.div
                initial={{ opacity: 0, y: -16, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.97 }}
                transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                style={{ width, x: '-50%' }}
                className={cn(
                  'fixed left-1/2 top-[18vh] z-[60]',
                  'glass rounded-2xl shadow-soft p-0 max-w-[92vw] flex flex-col overflow-hidden'
                )}
              >
                <Dialog.Title className="sr-only">Command palette</Dialog.Title>
                <div className="flex items-center gap-2 px-3.5 py-3 border-b border-border">
                  <Search size={15} className="text-text-dim" />
                  <input
                    ref={inputRef}
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value)
                      setActive(0)
                    }}
                    onKeyDown={onKey}
                    placeholder={placeholder}
                    className="flex-1 bg-transparent text-sm text-text outline-none placeholder:text-text-mute"
                  />
                  <kbd className="text-[10px] text-text-mute border border-border rounded px-1.5 py-0.5">
                    Esc
                  </kbd>
                </div>
                <div ref={listRef} className="max-h-[55vh] overflow-y-auto py-1">
                  {filtered.length === 0 && (
                    <div className="px-4 py-10 text-center text-sm text-text-mute">
                      {emptyMessage}
                    </div>
                  )}
                  {grouped.map(([group, list]) => (
                    <div key={group}>
                      <div className="px-3 pt-2 pb-1 text-[10px] uppercase tracking-wider text-text-mute font-semibold">
                        {group}
                      </div>
                      {list.map((item) => {
                        const idx = runningIndex++
                        const isActive = idx === active
                        return (
                          <button
                            key={item.id}
                            data-idx={idx}
                            onMouseEnter={() => setActive(idx)}
                            onClick={() => {
                              onClose()
                              runItem(item)
                            }}
                            className={cn(
                              'w-full px-3 py-2 flex items-center gap-3 text-left',
                              isActive ? 'bg-surface-3' : 'hover:bg-surface-2'
                            )}
                          >
                            <div
                              className={cn(
                                'h-7 w-7 rounded-md flex items-center justify-center flex-shrink-0',
                                isActive
                                  ? 'bg-accent/20 text-accent'
                                  : 'bg-surface-2 text-text-dim'
                              )}
                            >
                              {item.icon}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="text-sm text-text truncate">{item.label}</div>
                              {item.description && (
                                <div className="text-[11px] text-text-mute truncate">
                                  {item.description}
                                </div>
                              )}
                            </div>
                            {item.shortcut && (
                              <kbd className="text-[10px] text-text-mute border border-border rounded px-1.5 py-0.5">
                                {item.shortcut}
                              </kbd>
                            )}
                          </button>
                        )
                      })}
                    </div>
                  ))}
                </div>
                <div className="px-3 py-2 border-t border-border flex items-center gap-3 text-[10px] text-text-mute">
                  <span className="flex items-center gap-1">
                    <kbd className="border border-border rounded px-1">↑</kbd>
                    <kbd className="border border-border rounded px-1">↓</kbd>
                    navigate
                  </span>
                  <span className="flex items-center gap-1">
                    <kbd className="border border-border rounded px-1">Enter</kbd>
                    select
                  </span>
                </div>
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  )
}

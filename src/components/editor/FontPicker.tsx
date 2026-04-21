import * as Popover from '@radix-ui/react-popover'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, ChevronDown, Loader2, Monitor, Search, Type } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { cn } from '@/lib/cn'
import {
  FONT_OPTIONS,
  SCRIPT_LABELS,
  SCRIPT_ORDER,
  type FontOption,
  type FontScript,
  buildSystemFamilyStack,
  findFontByFamily
} from '@/lib/fonts'
import {
  getCachedSystemFonts,
  isLocalFontsApiAvailable,
  loadSystemFonts
} from '@/lib/systemFonts'

interface FontPickerProps {
  family: string | undefined
  onChange(family: string): void
  width?: number
}

interface SystemFontEntry extends FontOption {
  source: 'system'
  script: 'system'
}

const PREVIEW_TEXT = 'Aa Bb Cc 123'

function makeSystemEntry(family: string): SystemFontEntry {
  return {
    id: `sys::${family}`,
    label: family,
    family: buildSystemFamilyStack(family),
    script: 'system',
    source: 'system'
  }
}

function describeSelection(value: string | undefined): {
  label: string
  family: string
  source: 'bundled' | 'system' | 'unknown'
} {
  if (!value || !value.trim()) {
    return { label: 'Inter', family: 'Inter, sans-serif', source: 'bundled' }
  }
  const bundled = findFontByFamily(value)
  if (bundled) return { label: bundled.label, family: bundled.family, source: 'bundled' }
  const first = value.split(',')[0]?.replace(/['"]/g, '').trim() ?? value
  return { label: first || value, family: value, source: 'system' }
}

export function FontPicker({ family, onChange, width = 200 }: FontPickerProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [systemFonts, setSystemFonts] = useState<SystemFontEntry[]>(() =>
    (getCachedSystemFonts() ?? []).map((f) => makeSystemEntry(f.family))
  )
  const [systemLoading, setSystemLoading] = useState(false)
  const [systemError, setSystemError] = useState<string | null>(null)
  const [systemRequested, setSystemRequested] = useState(() => getCachedSystemFonts() !== null)
  const inputRef = useRef<HTMLInputElement>(null)

  const selection = useMemo(() => describeSelection(family), [family])

  useEffect(() => {
    if (!open) return
    const id = window.setTimeout(() => inputRef.current?.focus(), 60)
    return () => window.clearTimeout(id)
  }, [open])

  async function fetchSystem(): Promise<void> {
    setSystemLoading(true)
    setSystemError(null)
    setSystemRequested(true)
    try {
      const fonts = await loadSystemFonts()
      setSystemFonts(fonts.map((f) => makeSystemEntry(f.family)))
      if (fonts.length === 0) {
        setSystemError('No installed fonts could be enumerated.')
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not list installed fonts'
      setSystemError(msg)
    } finally {
      setSystemLoading(false)
    }
  }

  useEffect(() => {
    if (open && !systemRequested && getCachedSystemFonts() === null) {
      void fetchSystem()
    }
  }, [open, systemRequested])

  const allOptions = useMemo<FontOption[]>(() => {
    return [...FONT_OPTIONS, ...systemFonts]
  }, [systemFonts])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return allOptions
    return allOptions.filter(
      (f) => f.label.toLowerCase().includes(q) || f.family.toLowerCase().includes(q)
    )
  }, [allOptions, query])

  const grouped = useMemo(() => {
    const groups = new Map<FontScript, FontOption[]>()
    for (const opt of filtered) {
      const key = opt.script
      if (!groups.has(key)) groups.set(key, [])
      groups.get(key)!.push(opt)
    }
    return SCRIPT_ORDER.map((script) => ({ script, items: groups.get(script) ?? [] })).filter(
      (g) => g.items.length > 0
    )
  }, [filtered])

  function applyFont(opt: FontOption): void {
    onChange(opt.family)
    setOpen(false)
    setQuery('')
  }

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <button
          style={{ width }}
          className={cn(
            'inline-flex h-8 items-center justify-between gap-2 rounded-md',
            'bg-surface-2 px-2.5 text-sm text-text border border-border-strong',
            'hover:bg-surface-3 transition-colors outline-none',
            'focus-visible:ring-2 focus-visible:ring-accent/50'
          )}
          title={`Font: ${selection.label}`}
        >
          <span
            className="truncate text-left"
            style={{ fontFamily: selection.family }}
          >
            {selection.label}
          </span>
          <ChevronDown size={14} className="text-text-dim flex-shrink-0" />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <AnimatePresence>
          {open && (
            <Popover.Content
              asChild
              align="start"
              sideOffset={6}
              collisionPadding={12}
              forceMount
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.96, y: -4 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97, y: -2 }}
                transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                className="glass rounded-xl shadow-soft z-[60] w-[320px] flex flex-col overflow-hidden"
              >
                <div className="flex items-center gap-2 px-2.5 py-2 border-b border-border">
                  <Search size={14} className="text-text-mute flex-shrink-0" />
                  <input
                    ref={inputRef}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search bundled & system fonts…"
                    className="flex-1 bg-transparent text-sm text-text placeholder:text-text-mute outline-none"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && filtered[0]) applyFont(filtered[0])
                      if (e.key === 'Escape') setOpen(false)
                    }}
                  />
                  {query && (
                    <button
                      onClick={() => setQuery('')}
                      className="text-[11px] text-text-mute hover:text-text"
                    >
                      clear
                    </button>
                  )}
                </div>

                <div className="max-h-[360px] overflow-y-auto py-1">
                  {grouped.length === 0 && (
                    <div className="px-3 py-6 text-center text-xs text-text-mute">
                      No fonts match “{query}”
                    </div>
                  )}
                  {grouped.map((group) => (
                    <div key={group.script} className="mb-1 last:mb-0">
                      <div className="flex items-center gap-1.5 px-3 pt-2 pb-1 text-[10px] uppercase tracking-wider text-text-mute">
                        {group.script === 'system' ? (
                          <Monitor size={10} />
                        ) : (
                          <Type size={10} />
                        )}
                        <span>{SCRIPT_LABELS[group.script]}</span>
                        <span className="ml-auto text-text-mute/70">
                          {group.items.length}
                        </span>
                      </div>
                      {group.items.map((opt) => {
                        const isActive = opt.family === selection.family
                        return (
                          <button
                            key={opt.id}
                            onClick={() => applyFont(opt)}
                            className={cn(
                              'group w-full text-left px-3 py-1.5 flex items-center gap-2',
                              'hover:bg-surface-3 transition-colors',
                              isActive && 'bg-surface-3/70'
                            )}
                          >
                            <span
                              className="flex-1 truncate text-[13px]"
                              style={{ fontFamily: opt.family }}
                            >
                              {opt.label}
                            </span>
                            <span
                              className="text-[11px] text-text-mute opacity-0 group-hover:opacity-100 transition-opacity"
                              style={{ fontFamily: opt.family }}
                            >
                              {PREVIEW_TEXT}
                            </span>
                            {isActive && (
                              <Check size={12} className="text-accent flex-shrink-0" />
                            )}
                          </button>
                        )
                      })}
                    </div>
                  ))}
                </div>

                <div className="border-t border-border px-3 py-2 flex items-center gap-2 text-[11px] text-text-mute">
                  {systemLoading ? (
                    <>
                      <Loader2 size={11} className="animate-spin" />
                      <span>Scanning installed fonts…</span>
                    </>
                  ) : systemRequested ? (
                    systemError ? (
                      <span className="text-warn truncate" title={systemError}>
                        {systemError}
                      </span>
                    ) : (
                      <span>{systemFonts.length} system fonts available</span>
                    )
                  ) : (
                    <button
                      onClick={() => void fetchSystem()}
                      className="text-text-dim hover:text-text"
                    >
                      Load installed system fonts
                    </button>
                  )}
                  <span className="ml-auto">
                    {isLocalFontsApiAvailable() ? 'Local Fonts API' : 'Common fonts'}
                  </span>
                </div>
              </motion.div>
            </Popover.Content>
          )}
        </AnimatePresence>
      </Popover.Portal>
    </Popover.Root>
  )
}

import { useMemo } from 'react'
import { FileText, Pin } from 'lucide-react'
import { CommandPalette, type PaletteItem } from './CommandPalette'
import { useLibraryStore } from '@/store/library'
import { useTabsStore } from '@/store/tabs'
import { useSettingsStore } from '@/store/settings'

const EMPTY_PINNED: string[] = []

interface QuickSwitcherProps {
  open: boolean
  onClose(): void
}

export function QuickSwitcher({ open, onClose }: QuickSwitcherProps) {
  const scripts = useLibraryStore((s) => s.scripts)
  const open_ = useTabsStore((s) => s.open)
  const pinnedIds = useSettingsStore((s) => s.settings?.pinnedIds) ?? EMPTY_PINNED

  const items: PaletteItem[] = useMemo(() => {
    const sorted = [...scripts].sort((a, b) => {
      const ap = pinnedIds.includes(a.id) ? 1 : 0
      const bp = pinnedIds.includes(b.id) ? 1 : 0
      if (ap !== bp) return bp - ap
      return b.updatedAt - a.updatedAt
    })
    return sorted.map((s) => ({
      id: s.id,
      label: s.title || 'Untitled',
      description: relativeDate(s.updatedAt),
      keywords: s.title,
      group: pinnedIds.includes(s.id) ? 'Pinned' : 'Recent',
      icon: pinnedIds.includes(s.id) ? <Pin size={13} /> : <FileText size={13} />,
      perform: () => open_(s.id)
    }))
  }, [scripts, pinnedIds, open_])

  return (
    <CommandPalette
      open={open}
      onClose={onClose}
      items={items}
      placeholder="Find a script…"
      emptyMessage="No scripts found. Create one with Ctrl+N."
    />
  )
}

function relativeDate(ts: number): string {
  const diff = Date.now() - ts
  const m = Math.floor(diff / 60000)
  if (m < 1) return 'just now'
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  const d = Math.floor(h / 24)
  if (d < 30) return `${d}d ago`
  return new Date(ts).toLocaleDateString()
}

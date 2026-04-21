import { useEffect, useMemo, useState } from 'react'
import { useTabsStore } from '@/store/tabs'
import { Languages, FileText, Clock, Hash, BookOpen, Target, Keyboard } from 'lucide-react'
import { useEditorPanels } from '@/store/editor'
import { useSettingsStore } from '@/store/settings'
import { formatReadingTime } from '@/lib/stats'
import { plainTextWordCount } from '@shared/wordCount'
import { Tooltip } from '@/components/ui/Tooltip'

function relativeTime(ts: number): string {
  const d = Date.now() - ts
  if (d < 5000) return 'just now'
  if (d < 60000) return `${Math.floor(d / 1000)}s ago`
  if (d < 3600000) return `${Math.floor(d / 60000)}m ago`
  if (d < 86400000) return `${Math.floor(d / 3600000)}h ago`
  return new Date(ts).toLocaleDateString()
}

export function StatusBar() {
  const tab = useTabsStore((s) => s.tabs.find((t) => t.id === s.activeId) ?? null)
  const focusMode = useEditorPanels((s) => s.focusMode)
  const setShortcutsOpen = useEditorPanels((s) => s.setShortcutsOpen)
  const settings = useSettingsStore((s) => s.settings)

  const [, forceTick] = useState(0)
  useEffect(() => {
    const id = window.setInterval(() => forceTick((n) => n + 1), 30_000)
    return () => window.clearInterval(id)
  }, [])

  const liveWordCount = useMemo(() => {
    if (!tab) return 0
    if (tab.dirty) return plainTextWordCount(tab.content)
    return tab.meta.wordCount
  }, [tab])

  if (focusMode) return null

  const showWordCount = settings?.showWordCount ?? true
  const showReadingTime = settings?.showReadingTime ?? true
  const dailyGoal = settings?.dailyWordGoal ?? 0
  const goal = tab?.meta.wordGoal ?? dailyGoal
  const goalPct = goal > 0 ? Math.min(100, Math.round((liveWordCount / goal) * 100)) : 0

  return (
    <div className="h-7 flex items-center px-3 gap-3 text-[11px] text-text-dim border-t border-border bg-surface/60">
      {tab ? (
        <>
          <span className="flex items-center gap-1.5 max-w-[200px] truncate">
            <FileText size={11} />
            <span className="truncate">{tab.meta.title || 'Untitled'}</span>
          </span>
          {showWordCount && (
            <Tooltip
              label={`${liveWordCount.toLocaleString()} ${liveWordCount === 1 ? 'word' : 'words'}`}
              side="top"
            >
              <span className="flex items-center gap-1.5 tabular-nums">
                <Hash size={11} />
                {liveWordCount.toLocaleString()} {liveWordCount === 1 ? 'word' : 'words'}
              </span>
            </Tooltip>
          )}
          {showReadingTime && liveWordCount > 0 && (
            <Tooltip label={`Estimated at 220 wpm`} side="top">
              <span className="flex items-center gap-1.5 tabular-nums">
                <BookOpen size={11} />
                {formatReadingTime(liveWordCount)}
              </span>
            </Tooltip>
          )}
          {goal > 0 && liveWordCount > 0 && (
            <Tooltip
              label={`${liveWordCount.toLocaleString()} of ${goal.toLocaleString()} words goal (${goalPct}%)`}
              side="top"
            >
              <span className="flex items-center gap-1.5">
                <Target size={11} className={goalPct >= 100 ? 'text-ok' : 'text-accent'} />
                <span className="relative h-1.5 w-20 rounded-full bg-surface-3 overflow-hidden">
                  <span
                    className={`absolute inset-y-0 left-0 transition-all rounded-full ${goalPct >= 100 ? 'bg-ok' : 'bg-accent'}`}
                    style={{ width: `${goalPct}%` }}
                  />
                </span>
                <span className="tabular-nums">{goalPct}%</span>
              </span>
            </Tooltip>
          )}
          <span className="flex items-center gap-1.5">
            <Languages size={11} />
            {tab.meta.language === 'auto' ? 'auto' : tab.meta.language}
          </span>
          <span className="flex items-center gap-1.5">
            <Clock size={11} />
            saved {relativeTime(tab.meta.updatedAt)}
          </span>
          {tab.dirty && (
            <span className="text-warn flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-warn animate-pulse" />
              unsaved
            </span>
          )}
          {tab.saving && (
            <span className="text-accent flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-accent animate-pulse" />
              saving…
            </span>
          )}
        </>
      ) : (
        <span>No script open</span>
      )}
      <Tooltip label="Show keyboard shortcuts" shortcut="Ctrl+/" side="top">
        <button
          onClick={() => setShortcutsOpen(true)}
          className="ml-auto inline-flex items-center gap-1.5 hover:text-text"
        >
          <Keyboard size={11} />
          shortcuts
        </button>
      </Tooltip>
      <span className="opacity-60">v0.1.0</span>
    </div>
  )
}

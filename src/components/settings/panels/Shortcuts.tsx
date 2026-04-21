import { SectionHeader } from './common'

const ROWS: { keys: string; label: string }[] = [
  { keys: 'Ctrl+K', label: 'Command palette' },
  { keys: 'Ctrl+P', label: 'Quick switcher' },
  { keys: 'Ctrl+,', label: 'Open settings' },
  { keys: 'Ctrl+/', label: 'Show keyboard shortcuts' },
  { keys: 'Ctrl+N', label: 'New script' },
  { keys: 'Ctrl+S', label: 'Save now' },
  { keys: 'Ctrl+E', label: 'Export script' },
  { keys: 'Ctrl+O', label: 'Import file' },
  { keys: 'Ctrl+F', label: 'Find' },
  { keys: 'Ctrl+H', label: 'Find & replace' },
  { keys: 'Ctrl+B', label: 'Bold / toggle sidebar' },
  { keys: 'Ctrl+I', label: 'Italic' },
  { keys: 'Ctrl+U', label: 'Underline' },
  { keys: 'Ctrl+G', label: 'Grammar panel' },
  { keys: 'Ctrl+T', label: 'Translate panel' },
  { keys: 'Ctrl+Shift+P', label: 'Pen mode (overlay)' },
  { keys: 'Ctrl+Shift+V', label: 'Paste image' },
  { keys: 'F11', label: 'Focus mode' }
]

export function Shortcuts(): JSX.Element {
  return (
    <div className="space-y-5">
      <SectionHeader
        title="Keyboard shortcuts"
        description="The most common shortcuts. Press Ctrl+/ from anywhere to bring up the cheat sheet overlay."
      />
      <div className="grid grid-cols-2 gap-x-8 gap-y-2">
        {ROWS.map((r) => (
          <div key={r.keys + r.label} className="flex items-center justify-between gap-3">
            <span className="text-sm text-text-dim">{r.label}</span>
            <span className="flex items-center gap-1 text-[10px] text-text-dim">
              {r.keys.split('+').map((part, i) => (
                <span key={i} className="flex items-center gap-1">
                  {i > 0 && <span className="text-text-mute">+</span>}
                  <kbd className="border border-border-strong rounded px-1.5 py-0.5 bg-surface-2">
                    {part}
                  </kbd>
                </span>
              ))}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

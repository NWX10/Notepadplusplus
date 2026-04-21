import { Modal } from '@/components/ui/Modal'

interface ShortcutsOverlayProps {
  open: boolean
  onClose(): void
}

interface SC {
  keys: string
  label: string
}

const GROUPS: { title: string; items: SC[] }[] = [
  {
    title: 'Navigation',
    items: [
      { keys: 'Ctrl+K', label: 'Open command palette' },
      { keys: 'Ctrl+P', label: 'Quick switcher (find script)' },
      { keys: 'Ctrl+,', label: 'Open settings' },
      { keys: 'Ctrl+/', label: 'Show this shortcut overlay' },
      { keys: 'Ctrl+B', label: 'Toggle sidebar (outside editor)' },
      { keys: 'Ctrl+Tab', label: 'Cycle next tab' },
      { keys: 'Ctrl+Shift+Tab', label: 'Cycle previous tab' },
      { keys: 'Ctrl+W', label: 'Close current tab' },
      { keys: 'Esc', label: 'Exit pen/find mode' }
    ]
  },
  {
    title: 'Editor',
    items: [
      { keys: 'Ctrl+Z / Ctrl+Y', label: 'Undo / Redo' },
      { keys: 'Ctrl+B', label: 'Bold (in editor)' },
      { keys: 'Ctrl+I', label: 'Italic' },
      { keys: 'Ctrl+U', label: 'Underline' },
      { keys: 'Ctrl+K (in editor)', label: 'Add link to selection' },
      { keys: 'Ctrl+F', label: 'Find in script' },
      { keys: 'Ctrl+H', label: 'Find & replace' },
      { keys: 'Ctrl+V', label: 'Paste (text & images)' },
      { keys: 'F11', label: 'Focus mode' }
    ]
  },
  {
    title: 'AI / Tools',
    items: [
      { keys: 'Ctrl+G', label: 'Toggle grammar panel' },
      { keys: 'Ctrl+T', label: 'Toggle translate panel' },
      { keys: 'Ctrl+Shift+P', label: 'Toggle pen mode (overlay drawing)' },
      { keys: 'Ctrl+Shift+I', label: 'Search images on the web' }
    ]
  },
  {
    title: 'Library',
    items: [
      { keys: 'Ctrl+N', label: 'New script' },
      { keys: 'Ctrl+Shift+N', label: 'New folder' },
      { keys: 'Ctrl+S', label: 'Save (auto-save also runs)' },
      { keys: 'Ctrl+E', label: 'Export current script' },
      { keys: 'Ctrl+O', label: 'Import script from file' }
    ]
  },
  {
    title: 'Pen mode',
    items: [
      { keys: 'P', label: 'Switch to pen' },
      { keys: 'E', label: 'Switch to eraser' },
      { keys: 'Z', label: 'Undo last stroke' },
      { keys: 'Y / Shift+Z', label: 'Redo' },
      { keys: '[ / ]', label: 'Decrease / increase brush size' },
      { keys: 'C', label: 'Clear all strokes (asks for confirmation)' },
      { keys: 'Esc', label: 'Exit pen mode (drawings remain visible)' }
    ]
  }
]

export function ShortcutsOverlay({ open, onClose }: ShortcutsOverlayProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Keyboard shortcuts"
      description="Press Ctrl+/ anytime to bring this back."
      width={680}
    >
      <div className="grid grid-cols-2 gap-x-8 gap-y-4 mt-2">
        {GROUPS.map((g) => (
          <div key={g.title}>
            <div className="text-[10px] uppercase tracking-wider text-text-mute font-semibold mb-2">
              {g.title}
            </div>
            <div className="space-y-1.5">
              {g.items.map((it) => (
                <div key={it.keys + it.label} className="flex items-center justify-between gap-3">
                  <span className="text-sm text-text-dim">{it.label}</span>
                  <span className="flex items-center gap-1 text-[10px] text-text-dim">
                    {it.keys.split(' / ').map((part, i) => (
                      <span key={i} className="flex items-center gap-1">
                        {i > 0 && <span className="text-text-mute">/</span>}
                        {part.split('+').map((seg, j) => (
                          <span key={j} className="flex items-center gap-1">
                            {j > 0 && <span className="text-text-mute">+</span>}
                            <kbd className="border border-border-strong rounded px-1.5 py-0.5 bg-surface-2">
                              {seg}
                            </kbd>
                          </span>
                        ))}
                      </span>
                    ))}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Modal>
  )
}

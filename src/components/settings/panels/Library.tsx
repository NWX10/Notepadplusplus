import { Eye } from 'lucide-react'
import { ipc } from '@/lib/ipc'
import { Field, type PanelProps, SectionHeader } from './common'

interface LibraryProps extends PanelProps {
  pickFolder(): void | Promise<void>
}

export function Library({ draft, set, pickFolder }: LibraryProps): JSX.Element {
  return (
    <div className="space-y-7">
      <SectionHeader
        title="Storage location"
        description="All your scripts, sketches, and pasted images live here as JSON and image files. You can move the folder anytime."
      />
      <Field label="Library folder">
        <div className="flex items-center gap-2 w-full">
          <input
            value={draft.libraryPath ?? '(default location)'}
            readOnly
            className="flex-1 bg-surface-2 border border-border rounded-md px-2.5 py-1.5 text-xs text-text-dim outline-none"
          />
          <button
            onClick={pickFolder}
            className="h-8 px-3 rounded-md text-xs bg-surface-3 text-text border border-border-strong hover:bg-surface"
          >
            Browse…
          </button>
          <button
            onClick={() => set('libraryPath', null)}
            className="h-8 px-3 rounded-md text-xs text-text-mute hover:text-text"
          >
            Reset
          </button>
        </div>
      </Field>
      <button
        onClick={() => ipc.library.revealLibrary()}
        className="text-xs text-accent hover:underline inline-flex items-center gap-1.5"
      >
        <Eye size={12} /> Reveal library in file explorer
      </button>
    </div>
  )
}

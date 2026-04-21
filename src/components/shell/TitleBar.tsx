import { Minus, Square, X, Sparkles } from 'lucide-react'
import { ipc } from '@/lib/ipc'
import { MediaControls } from './MediaControls'

export function TitleBar() {
  return (
    <div className="titlebar-drag h-8 flex items-center justify-between px-2 bg-bg select-none">
      <div className="flex items-center gap-2 px-2 text-text-dim">
        <Sparkles size={12} className="text-accent" />
        <span className="text-[11px] tracking-wider uppercase">Notepad++ Creator</span>
      </div>
      <div className="titlebar-no-drag flex items-center gap-2">
        <MediaControls />
        <div className="flex items-center">
          <button
            onClick={() => ipc.app.minimize()}
            className="h-8 w-10 flex items-center justify-center text-text-dim hover:bg-surface-2 hover:text-text transition-colors"
            aria-label="Minimize"
          >
            <Minus size={14} />
          </button>
          <button
            onClick={() => ipc.app.maximizeToggle()}
            className="h-8 w-10 flex items-center justify-center text-text-dim hover:bg-surface-2 hover:text-text transition-colors"
            aria-label="Maximize"
          >
            <Square size={11} />
          </button>
          <button
            onClick={() => ipc.app.close()}
            className="h-8 w-10 flex items-center justify-center text-text-dim hover:bg-danger hover:text-white transition-colors"
            aria-label="Close"
          >
            <X size={14} />
          </button>
        </div>
      </div>
    </div>
  )
}

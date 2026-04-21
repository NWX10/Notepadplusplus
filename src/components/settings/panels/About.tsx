import { Sparkles } from 'lucide-react'

export function About(): JSX.Element {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <div className="h-14 w-14 rounded-2xl bg-accent/15 border border-accent/30 inline-flex items-center justify-center shadow-glow">
          <Sparkles size={26} className="text-accent" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-text">Notepad++ Creator</h2>
          <div className="text-[12px] text-text-mute">Version 0.1.0 • Desktop edition</div>
        </div>
      </div>
      <p className="text-sm text-text-dim leading-relaxed">
        A focused, dark notepad designed for content creators and scriptwriters. It mixes a modern
        rich-text editor with image pasting, sketching, grammar checks for English and Arabic, and
        on-demand translation.
      </p>
      <div className="rounded-lg border border-border bg-surface-2/40 px-4 py-3">
        <div className="text-[11px] uppercase tracking-wider text-accent font-semibold mb-2">
          Built with
        </div>
        <div className="flex flex-wrap gap-1.5 text-[11px] text-text-dim">
          {[
            'Electron',
            'React',
            'Tiptap',
            'Tailwind',
            'Framer Motion',
            'Konva',
            'Zustand',
            'Radix UI'
          ].map((t) => (
            <span key={t} className="px-2 py-0.5 rounded bg-surface-3 border border-border">
              {t}
            </span>
          ))}
        </div>
      </div>
      <div className="text-[11px] text-text-mute">
        Crafted with care. Press Ctrl+/ to learn the shortcuts.
      </div>
    </div>
  )
}

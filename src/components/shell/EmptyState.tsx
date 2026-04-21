import { motion } from 'framer-motion'
import {
  FileText,
  FileType2,
  Sparkles,
  Keyboard,
  Search,
  Pen,
  Languages,
  CheckCircle2,
  Plus,
  Upload
} from 'lucide-react'
import { useLibraryStore } from '@/store/library'
import { useTabsStore } from '@/store/tabs'
import { useEditorPanels } from '@/store/editor'
import { ipc } from '@/lib/ipc'
import { fileToDoc } from '@/lib/import'
import { toast } from '@/store/toasts'
import { cn } from '@/lib/cn'

export function EmptyState() {
  const scripts = useLibraryStore((s) => s.scripts)
  const createScript = useLibraryStore((s) => s.createScript)
  const open = useTabsStore((s) => s.open)
  const setSwitcherOpen = useEditorPanels((s) => s.setSwitcherOpen)
  const setShortcutsOpen = useEditorPanels((s) => s.setShortcutsOpen)
  const setCommandOpen = useEditorPanels((s) => s.setCommandOpen)
  const toggleGrammar = useEditorPanels((s) => s.toggleGrammar)
  const toggleTranslate = useEditorPanels((s) => s.toggleTranslate)
  const togglePenMode = useEditorPanels((s) => s.togglePenMode)

  const recents = scripts.slice(0, 6)

  async function newScript() {
    const meta = await createScript({})
    await open(meta.id)
  }

  async function importFile() {
    const r = await ipc.files.importScript()
    if (!r) return
    const doc = fileToDoc(r.content, r.format)
    const meta = await createScript({ title: r.title })
    await ipc.files.writeScript({ id: meta.id, content: doc, meta: { title: r.title } })
    await open(meta.id)
    toast.success('Imported', r.title)
  }

  async function importPdf() {
    try {
      const meta = await ipc.pdf.importFromDisk({ folderId: null })
      if (!meta) return
      await useLibraryStore.getState().load()
      await open(meta.id)
      toast.success('PDF imported', meta.title)
    } catch (err) {
      toast.error('Could not open PDF', (err as Error).message)
    }
  }

  async function newScriptThen(action: () => void) {
    const meta = await createScript({})
    await open(meta.id)
    setTimeout(action, 80)
  }

  return (
    <div className="absolute inset-0 overflow-y-auto bg-aurora">
      <div className="min-h-full flex items-center justify-center px-8 py-10">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 220, damping: 26 }}
          className="w-full max-w-3xl"
        >
          <div className="flex flex-col items-center text-center mb-10">
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.1, type: 'spring', stiffness: 220, damping: 18 }}
              className="inline-flex items-center justify-center h-16 w-16 rounded-2xl bg-accent/10 border border-accent/30 mb-5 shadow-glow"
            >
              <Sparkles size={28} className="text-accent" />
            </motion.div>
            <h1 className="text-3xl font-display font-semibold mb-2 tracking-tight">
              Welcome, creator.
            </h1>
            <p className="text-sm text-text-dim max-w-md leading-relaxed">
              A dark, focused space for your scripts. Mix fonts, paste images, sketch ideas,
              check grammar in English or Arabic, and translate on the fly.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 mb-10">
            <PrimaryAction onClick={newScript} icon={<Plus size={14} />} label="New script" hint="Ctrl+N" />
            <SecondaryAction
              onClick={importPdf}
              icon={<FileType2 size={14} />}
              label="Open a PDF"
            />
            <SecondaryAction
              onClick={() => setCommandOpen(true)}
              icon={<Sparkles size={14} />}
              label="Command palette"
              hint="Ctrl+K"
            />
            <SecondaryAction
              onClick={importFile}
              icon={<Upload size={14} />}
              label="Import file"
              hint="Ctrl+O"
            />
          </div>

          {recents.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-3 px-1">
                <h2 className="text-[11px] uppercase tracking-wider text-text-mute font-semibold">
                  Recent scripts
                </h2>
                <button
                  onClick={() => setSwitcherOpen(true)}
                  className="text-[11px] text-text-dim hover:text-accent flex items-center gap-1.5"
                >
                  <Search size={11} /> Find any script
                </button>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5">
                {recents.map((s, i) => (
                  <motion.button
                    key={s.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.04 * i }}
                    whileHover={{ y: -2 }}
                    onClick={() => open(s.id)}
                    className={cn(
                      'group relative text-left rounded-lg border border-border bg-surface-2/40',
                      'px-3.5 py-3 hover:border-accent/40 hover:bg-surface-2 transition-colors'
                    )}
                  >
                    <div className="flex items-start gap-2.5">
                      <div className="h-7 w-7 rounded-md bg-surface flex items-center justify-center text-text-dim group-hover:text-accent">
                        {s.kind === 'pdf' ? <FileType2 size={14} /> : <FileText size={14} />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm text-text font-medium truncate">
                          {s.title || 'Untitled'}
                        </div>
                        <div className="text-[11px] text-text-mute mt-0.5">
                          {relativeDate(s.updatedAt)}
                          {' · '}
                          {s.kind === 'pdf'
                            ? `${s.pdfPageCount ?? 0} ${s.pdfPageCount === 1 ? 'page' : 'pages'}`
                            : `${s.wordCount} ${s.wordCount === 1 ? 'word' : 'words'}`}
                        </div>
                      </div>
                    </div>
                  </motion.button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-10 pt-7 border-t border-border">
            <div className="text-[11px] uppercase tracking-wider text-text-mute font-semibold mb-3">
              Quick tips
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
              <Tip
                icon={<Keyboard size={13} />}
                title="Ctrl+/"
                desc="See all shortcuts"
                onClick={() => setShortcutsOpen(true)}
              />
              <Tip
                icon={<CheckCircle2 size={13} />}
                title="Ctrl+G"
                desc="Grammar (EN/AR)"
                onClick={() => void newScriptThen(() => toggleGrammar())}
              />
              <Tip
                icon={<Languages size={13} />}
                title="Ctrl+T"
                desc="Translate selection"
                onClick={() => void newScriptThen(() => toggleTranslate())}
              />
              <Tip
                icon={<Pen size={13} />}
                title="Ctrl+Shift+P"
                desc="Sketch over text"
                onClick={() => void newScriptThen(() => togglePenMode())}
              />
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  )
}

function PrimaryAction({
  onClick,
  icon,
  label,
  hint
}: {
  onClick(): void
  icon: React.ReactNode
  label: string
  hint?: string
}) {
  return (
    <motion.button
      whileHover={{ scale: 1.03 }}
      whileTap={{ scale: 0.97 }}
      onClick={onClick}
      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-accent text-bg font-medium hover:bg-accent-2 hover:text-text transition-colors shadow-glow"
    >
      {icon}
      {label}
      {hint && (
        <kbd className="ml-1 text-[10px] bg-bg/30 text-bg/80 rounded px-1.5 py-0.5 font-mono">
          {hint}
        </kbd>
      )}
    </motion.button>
  )
}

function SecondaryAction({
  onClick,
  icon,
  label,
  hint
}: {
  onClick(): void
  icon: React.ReactNode
  label: string
  hint?: string
}) {
  return (
    <motion.button
      whileHover={{ scale: 1.03 }}
      whileTap={{ scale: 0.97 }}
      onClick={onClick}
      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-surface-2 border border-border text-text-dim hover:text-text hover:border-border-strong transition-colors"
    >
      {icon}
      <span className="text-sm">{label}</span>
      {hint && (
        <kbd className="text-[10px] text-text-mute border border-border rounded px-1.5 py-0.5 font-mono">
          {hint}
        </kbd>
      )}
    </motion.button>
  )
}

function Tip({
  icon,
  title,
  desc,
  onClick
}: {
  icon: React.ReactNode
  title: string
  desc: string
  onClick?(): void
}) {
  const Comp = (onClick ? motion.button : motion.div) as typeof motion.button
  return (
    <Comp
      whileHover={onClick ? { y: -2, scale: 1.02 } : undefined}
      onClick={onClick}
      className={cn(
        'flex items-center gap-2.5 px-3 py-2.5 rounded-lg bg-surface-2/50 border border-border text-left',
        onClick && 'cursor-pointer hover:border-accent/30 hover:bg-surface-2'
      )}
    >
      <span className="h-7 w-7 rounded-md bg-surface flex items-center justify-center text-text-dim">
        {icon}
      </span>
      <span className="min-w-0">
        <span className="block text-text font-mono text-[11px]">{title}</span>
        <span className="block text-text-mute text-[11px]">{desc}</span>
      </span>
    </Comp>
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

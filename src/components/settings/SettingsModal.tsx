import { useEffect, useMemo, useState } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Folder,
  Languages,
  Palette,
  Sparkles,
  Type,
  X,
  Keyboard,
  Info,
  Wand2,
  RotateCcw
} from 'lucide-react'
import { useSettingsStore, SETTINGS_DEFAULTS } from '@/store/settings'
import { Button } from '@/components/ui/Button'
import { ipc } from '@/lib/ipc'
import { cn } from '@/lib/cn'
import { toast } from '@/store/toasts'
import { variants } from '@/lib/animations'
import { applyAccent } from '@/lib/theme'
import type { AppSettings } from '@shared/types'
import {
  About,
  Appearance,
  EditorPanel,
  Grammar,
  Library,
  Shortcuts,
  Translation,
  Writing
} from './panels'

interface SettingsModalProps {
  open: boolean
  onClose(): void
}

interface CategoryDef {
  id: string
  label: string
  icon: typeof Palette
  description?: string
}

const CATEGORIES: CategoryDef[] = [
  { id: 'appearance', label: 'Appearance', icon: Palette },
  { id: 'editor', label: 'Editor', icon: Type },
  { id: 'writing', label: 'Writing', icon: Wand2 },
  { id: 'grammar', label: 'Grammar', icon: Sparkles },
  { id: 'translation', label: 'Translation', icon: Languages },
  { id: 'library', label: 'Library', icon: Folder },
  { id: 'shortcuts', label: 'Shortcuts', icon: Keyboard },
  { id: 'about', label: 'About', icon: Info }
]

function SettingsHeader(): JSX.Element {
  return (
    <div className="flex items-start justify-between px-5 pt-4 pb-3 border-b border-border">
      <div className="min-w-0">
        <Dialog.Title className="text-base font-semibold text-text">Settings</Dialog.Title>
        <Dialog.Description className="mt-0.5 text-[11px] text-text-mute">
          Personalize your editor and configure integrations.
        </Dialog.Description>
      </div>
      <Dialog.Close asChild>
        <button
          className="text-text-dim hover:text-text rounded-md h-8 w-8 inline-flex items-center justify-center hover:bg-surface-2 outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
          aria-label="Close settings"
        >
          <X size={15} />
        </button>
      </Dialog.Close>
    </div>
  )
}

interface SettingsSidebarProps {
  active: string
  onSelect(id: string): void
}

function SettingsSidebar({ active, onSelect }: SettingsSidebarProps): JSX.Element {
  return (
    <nav className="w-[180px] flex-shrink-0 border-r border-border py-3 px-2 overflow-y-auto">
      {CATEGORIES.map((c) => {
        const Icon = c.icon
        const isActive = c.id === active
        return (
          <button
            key={c.id}
            onClick={() => onSelect(c.id)}
            className={cn(
              'w-full text-left flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-sm transition-colors mb-0.5 outline-none focus-visible:ring-2 focus-visible:ring-accent/50',
              isActive
                ? 'bg-accent/15 text-accent'
                : 'text-text-dim hover:bg-surface-2 hover:text-text'
            )}
          >
            <Icon size={14} className={isActive ? 'text-accent' : 'opacity-80'} />
            {c.label}
          </button>
        )
      })}
    </nav>
  )
}

interface SettingsContentProps {
  active: string
  draft: AppSettings
  set<K extends keyof AppSettings>(key: K, value: AppSettings[K]): void
  pickFolder(): Promise<void>
}

function SettingsContent({ active, draft, set, pickFolder }: SettingsContentProps): JSX.Element {
  return (
    <div className="flex-1 min-w-0 overflow-y-auto px-7 py-6">
      <AnimatePresence mode="wait">
        <motion.div
          key={active}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.15 }}
        >
          {active === 'appearance' && <Appearance draft={draft} set={set} />}
          {active === 'editor' && <EditorPanel draft={draft} set={set} />}
          {active === 'writing' && <Writing draft={draft} set={set} />}
          {active === 'grammar' && <Grammar draft={draft} set={set} />}
          {active === 'translation' && <Translation draft={draft} set={set} />}
          {active === 'library' && <Library draft={draft} set={set} pickFolder={pickFolder} />}
          {active === 'shortcuts' && <Shortcuts />}
          {active === 'about' && <About />}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}

interface SettingsFooterProps {
  dirty: boolean
  onReset(): void
  onCancel(): void
  onSave(): void
}

function SettingsFooter({ dirty, onReset, onCancel, onSave }: SettingsFooterProps): JSX.Element {
  return (
    <div className="px-5 py-3 border-t border-border bg-surface-2/40 flex items-center gap-2">
      <button
        onClick={onReset}
        className="inline-flex items-center gap-1.5 text-xs text-text-mute hover:text-text-dim outline-none focus-visible:ring-2 focus-visible:ring-accent/50 rounded"
      >
        <RotateCcw size={12} /> Restore defaults
      </button>
      <span className="ml-auto text-[11px] text-text-mute">
        {dirty ? 'Unsaved changes' : 'All saved'}
      </span>
      <button
        onClick={onCancel}
        className="h-8 px-3 rounded-md text-sm text-text-dim hover:text-text hover:bg-surface-2 outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
      >
        Cancel
      </button>
      <Button
        variant="primary"
        onClick={onSave}
        disabled={!dirty}
        className={!dirty ? 'opacity-60 cursor-default' : ''}
      >
        Save changes
      </Button>
    </div>
  )
}

export function SettingsModal({ open, onClose }: SettingsModalProps): JSX.Element {
  const settings = useSettingsStore((s) => s.settings)
  const update = useSettingsStore((s) => s.update)
  const reset = useSettingsStore((s) => s.reset)

  const [active, setActive] = useState<string>('appearance')
  const initial = useMemo(() => settings ?? SETTINGS_DEFAULTS, [settings])
  const [draft, setDraft] = useState<AppSettings>(initial)
  const [dirty, setDirty] = useState(false)

  useEffect(() => {
    if (open) {
      setDraft(settings ?? SETTINGS_DEFAULTS)
      setDirty(false)
    }
  }, [open, settings])

  useEffect(() => {
    if (!open) return
    applyAccent(draft.themeAccent)
  }, [open, draft.themeAccent])

  function set<K extends keyof AppSettings>(key: K, value: AppSettings[K]): void {
    setDraft((d) => ({ ...d, [key]: value }))
    setDirty(true)
  }

  async function pickFolder(): Promise<void> {
    try {
      const path = await ipc.settings.pickLibraryFolder()
      if (path) set('libraryPath', path)
    } catch {
      toast.error('Could not open folder picker')
    }
  }

  function cancel(): void {
    if (settings) applyAccent(settings.themeAccent)
    setDirty(false)
    onClose()
  }

  async function save(): Promise<void> {
    try {
      await update(draft)
      setDirty(false)
      toast.success('Settings saved')
      onClose()
    } catch {
      toast.error('Failed to save settings')
    }
  }

  async function resetAll(): Promise<void> {
    await reset()
    setDraft(SETTINGS_DEFAULTS)
    setDirty(false)
    toast.info('Settings restored to defaults')
  }

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(v) => {
        if (!v) cancel()
      }}
    >
      <AnimatePresence>
        {open && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16 }}
                className="fixed inset-0 z-40 bg-bg-deep/70 backdrop-blur-sm"
              />
            </Dialog.Overlay>
            <Dialog.Content asChild forceMount>
              <motion.div
                initial="initial"
                animate="animate"
                exit="exit"
                variants={variants.fadeScale}
                transition={{ type: 'spring', stiffness: 280, damping: 28 }}
                style={{ x: '-50%', y: '-50%' }}
                className="fixed left-1/2 top-1/2 z-50 glass rounded-2xl shadow-soft w-[920px] max-w-[95vw] h-[640px] max-h-[90vh] flex flex-col overflow-hidden"
              >
                <SettingsHeader />
                <div className="flex flex-1 min-h-0">
                  <SettingsSidebar active={active} onSelect={setActive} />
                  <SettingsContent
                    active={active}
                    draft={draft}
                    set={set}
                    pickFolder={pickFolder}
                  />
                </div>
                <SettingsFooter
                  dirty={dirty}
                  onReset={resetAll}
                  onCancel={cancel}
                  onSave={save}
                />
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  )
}

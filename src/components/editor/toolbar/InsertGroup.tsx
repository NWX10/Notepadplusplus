import type { Editor } from '@tiptap/react'
import { useState } from 'react'
import {
  ClipboardPaste,
  Image as ImageIcon,
  ImagePlus,
  PenSquare,
  Link as LinkIcon
} from 'lucide-react'
import { Tooltip } from '@/components/ui/Tooltip'
import { IconButton } from '@/components/ui/IconButton'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { useTabsStore } from '@/store/tabs'
import {
  applyImage as applyImageCmd,
  applyLink as applyLinkCmd,
  pasteClipboardImage
} from '../editorActions'
import { ToolbarDivider } from './ToolbarDivider'

interface InsertGroupProps {
  editor: Editor
  isActive: (name: string, attrs?: Record<string, unknown>) => boolean
  imageSearchOpen: boolean
  toggleImageSearch: (seed?: string) => void
}

export function InsertGroup({ editor, isActive, imageSearchOpen, toggleImageSearch }: InsertGroupProps) {
  const activeTab = useTabsStore((s) => s.tabs.find((t) => t.id === s.activeId) ?? null)
  const [linkOpen, setLinkOpen] = useState(false)
  const [linkValue, setLinkValue] = useState('')
  const [imageOpen, setImageOpen] = useState(false)
  const [imageValue, setImageValue] = useState('')

  function applyLink() {
    applyLinkCmd(editor, linkValue, true)
    setLinkOpen(false)
    setLinkValue('')
  }

  async function handlePasteClipboardImage() {
    await pasteClipboardImage(editor, activeTab?.id ?? null)
  }

  function applyImage() {
    if (applyImageCmd(editor, imageValue)) {
      setImageOpen(false)
      setImageValue('')
    }
  }

  return (
    <>
      <Tooltip label="Paste image from clipboard" shortcut="Ctrl+Shift+V">
        <IconButton onClick={handlePasteClipboardImage}>
          <ClipboardPaste size={14} />
        </IconButton>
      </Tooltip>
      <Tooltip label="Insert image from URL">
        <IconButton
          onClick={() => {
            setImageValue('')
            setImageOpen(true)
          }}
        >
          <ImageIcon size={14} />
        </IconButton>
      </Tooltip>
      <Tooltip label="Search images on the web" shortcut="Ctrl+Shift+I">
        <IconButton
          active={imageSearchOpen}
          tone="accent"
          onClick={() => {
            const { from, to } = editor.state.selection
            const seed = to > from ? editor.state.doc.textBetween(from, to, ' ').trim() : undefined
            toggleImageSearch(seed)
          }}
        >
          <ImagePlus size={14} />
        </IconButton>
      </Tooltip>
      <Tooltip label="Insert sketch block">
        <IconButton onClick={() => editor.chain().focus().insertSketch().run()}>
          <PenSquare size={14} />
        </IconButton>
      </Tooltip>

      <ToolbarDivider />

      <Tooltip label="Add link">
        <IconButton
          active={isActive('link')}
          onClick={() => {
            const previous = (editor.getAttributes('link').href as string | undefined) ?? ''
            setLinkValue(previous)
            setLinkOpen(true)
          }}
        >
          <LinkIcon size={14} />
        </IconButton>
      </Tooltip>

      <Modal
        open={linkOpen}
        onClose={() => setLinkOpen(false)}
        title="Insert link"
        description="Paste a URL to link the current selection. Leave empty to remove the link."
        width={460}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setLinkOpen(false)}>
              Cancel
            </Button>
            {linkValue.trim() && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setLinkValue('')
                  editor.chain().focus().unsetLink().run()
                  setLinkOpen(false)
                }}
              >
                Remove link
              </Button>
            )}
            <Button variant="primary" size="sm" onClick={applyLink}>
              Apply
            </Button>
          </div>
        }
      >
        <div className="flex flex-col gap-3">
          <label className="text-[11px] uppercase tracking-wider text-text-mute">URL</label>
          <input
            autoFocus
            value={linkValue}
            onChange={(e) => setLinkValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                applyLink()
              }
              if (e.key === 'Escape') setLinkOpen(false)
            }}
            placeholder="https://example.com"
            className="w-full bg-surface-2 border border-border-strong rounded-md px-3 py-2 text-sm outline-none focus:border-accent transition-colors"
          />
          <p className="text-[11px] text-text-mute">
            Tip: select text first, then add the link to wrap that text.
          </p>
        </div>
      </Modal>

      <Modal
        open={imageOpen}
        onClose={() => setImageOpen(false)}
        title="Insert image"
        description="Paste an image URL, or use Ctrl+V / drag &amp; drop to paste from clipboard."
        width={460}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setImageOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={applyImage} disabled={!imageValue.trim()}>
              Insert
            </Button>
          </div>
        }
      >
        <div className="flex flex-col gap-3">
          <label className="text-[11px] uppercase tracking-wider text-text-mute">Image URL</label>
          <input
            autoFocus
            value={imageValue}
            onChange={(e) => setImageValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                applyImage()
              }
              if (e.key === 'Escape') setImageOpen(false)
            }}
            placeholder="https://example.com/image.png"
            className="w-full bg-surface-2 border border-border-strong rounded-md px-3 py-2 text-sm outline-none focus:border-accent transition-colors"
          />
          <p className="text-[11px] text-text-mute">
            Tip: paste images directly with Ctrl+V or drag them into the editor — they'll be saved alongside this script.
          </p>
        </div>
      </Modal>
    </>
  )
}

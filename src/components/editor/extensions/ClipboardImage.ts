import { Extension } from '@tiptap/core'
import { Plugin, PluginKey } from '@tiptap/pm/state'
import { bytesToBase64 } from '@/lib/binary'

interface ClipboardImageOptions {
  scriptId: string | null
  onSave(input: { bytesBase64: string; ext: string }): Promise<{ url: string } | null>
  onClipboard(): Promise<{ url: string } | null>
}

export const ClipboardImage = Extension.create<ClipboardImageOptions>({
  name: 'clipboardImage',
  addOptions() {
    return {
      scriptId: null,
      onSave: async () => null,
      onClipboard: async () => null
    }
  },
  addProseMirrorPlugins() {
    const opts = this.options
    return [
      new Plugin({
        key: new PluginKey('clipboard-image-paste'),
        props: {
          handleDOMEvents: {
            paste: (view, event) => {
              const data = event.clipboardData
              if (!data) return false
              const file = Array.from(data.files ?? []).find((f) => f.type.startsWith('image/'))
              if (!file) {
                const items = Array.from(data.items ?? [])
                const imageItem = items.find((i) => i.type.startsWith('image/'))
                if (!imageItem) return false
                const blob = imageItem.getAsFile()
                if (!blob) return false
                event.preventDefault()
                void handleBlob(blob)
                return true
              }
              event.preventDefault()
              void handleBlob(file)
              return true

              async function handleBlob(blob: File): Promise<void> {
                const buf = new Uint8Array(await blob.arrayBuffer())
                const ext = (blob.type.split('/')[1] ?? 'png').toLowerCase()
                const result = await opts.onSave({ bytesBase64: bytesToBase64(buf), ext })
                if (!result) return
                const node = view.state.schema.nodes.image?.create({ src: result.url, alt: '' })
                if (!node) return
                view.dispatch(view.state.tr.replaceSelectionWith(node).scrollIntoView())
              }
            },
            drop: (view, event) => {
              const dt = event.dataTransfer
              if (!dt) return false
              const files = Array.from(dt.files ?? []).filter((f) => f.type.startsWith('image/'))
              if (files.length === 0) return false
              event.preventDefault()
              void (async () => {
                for (const file of files) {
                  const buf = new Uint8Array(await file.arrayBuffer())
                  const ext = (file.type.split('/')[1] ?? 'png').toLowerCase()
                  const result = await opts.onSave({ bytesBase64: bytesToBase64(buf), ext })
                  if (!result) continue
                  const node = view.state.schema.nodes.image?.create({ src: result.url, alt: '' })
                  if (!node) continue
                  view.dispatch(view.state.tr.replaceSelectionWith(node).scrollIntoView())
                }
              })()
              return true
            }
          }
        }
      })
    ]
  }
})

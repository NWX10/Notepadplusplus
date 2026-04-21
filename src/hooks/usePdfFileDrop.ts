import { useEffect, useState } from 'react'
import { ipc } from '@/lib/ipc'
import { toast } from '@/store/toasts'
import { bytesToBase64 } from '@/lib/binary'
import { useLibraryStore } from '@/store/library'
import { useTabsStore } from '@/store/tabs'

export function usePdfFileDrop(): boolean {
  const [dragActive, setDragActive] = useState(false)

  useEffect(() => {
    let counter = 0

    function hasFiles(e: DragEvent): boolean {
      const types = e.dataTransfer?.types
      return !!types && Array.from(types).includes('Files')
    }

    function onDragEnter(e: DragEvent): void {
      if (!hasFiles(e)) return
      counter += 1
      setDragActive(true)
    }
    function onDragLeave(e: DragEvent): void {
      if (!hasFiles(e)) return
      counter = Math.max(0, counter - 1)
      if (counter === 0) setDragActive(false)
    }
    function onDragOver(e: DragEvent): void {
      if (!hasFiles(e)) return
      e.preventDefault()
    }
    async function onDrop(e: DragEvent): Promise<void> {
      const files = e.dataTransfer?.files
      if (!files || files.length === 0) return
      e.preventDefault()
      counter = 0
      setDragActive(false)
      const file = Array.from(files).find(
        (f) => f.name.toLowerCase().endsWith('.pdf') || f.type === 'application/pdf'
      )
      if (!file) return
      try {
        const buffer = await file.arrayBuffer()
        const bytesBase64 = bytesToBase64(new Uint8Array(buffer))
        const meta = await ipc.pdf.importFromBytes({
          bytesBase64,
          filename: file.name,
          folderId: null
        })
        await useLibraryStore.getState().load()
        await useTabsStore.getState().open(meta.id)
        toast.success('PDF imported', meta.title)
      } catch (err) {
        toast.error('Could not import PDF', (err as Error).message)
      }
    }

    window.addEventListener('dragenter', onDragEnter)
    window.addEventListener('dragleave', onDragLeave)
    window.addEventListener('dragover', onDragOver)
    window.addEventListener('drop', onDrop)
    return () => {
      window.removeEventListener('dragenter', onDragEnter)
      window.removeEventListener('dragleave', onDragLeave)
      window.removeEventListener('dragover', onDragOver)
      window.removeEventListener('drop', onDrop)
    }
  }, [])

  return dragActive
}

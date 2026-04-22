import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Editor } from '@tiptap/react'
import { ipc } from '@/lib/ipc'
import { toast } from '@/store/toasts'
import { useTabsStore } from '@/store/tabs'
import { bytesToBase64 } from '@/lib/binary'
import { capitalize } from '@/lib/utils'
import type { ImageSearchProvider, ImageSearchResult } from '@shared/types'
import { MAX_UPLOAD_BYTES, PROVIDERS, type ImageInputState, type Mode } from './types'

interface UseImageSearchPanelProps {
  editor: Editor | null
  open: boolean
  initialQuery?: string | null
}

export function useImageSearchPanel({ editor, open, initialQuery }: UseImageSearchPanelProps) {
  const [mode, setMode] = useState<Mode>('text')
  const [provider, setProvider] = useState<ImageSearchProvider>('pinterest')

  const [query, setQuery] = useState('')
  const [submitted, setSubmitted] = useState('')

  const [imageInput, setImageInput] = useState<ImageInputState | null>(null)
  const [imageUrlInput, setImageUrlInput] = useState('')
  const [isDragOver, setIsDragOver] = useState(false)
  const [submittedImage, setSubmittedImage] = useState<ImageInputState | null>(null)

  const [results, setResults] = useState<ImageSearchResult[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [insertingId, setInsertingId] = useState<string | null>(null)

  const inputRef = useRef<HTMLInputElement | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  const activeTab = useTabsStore((s) => s.tabs.find((t) => t.id === s.activeId) ?? null)

  useEffect(() => {
    return () => {
      if (imageInput?.previewUrl?.startsWith('blob:')) {
        URL.revokeObjectURL(imageInput.previewUrl)
      }
    }
  }, [imageInput])

  useEffect(() => {
    if (!open) return
    setError(null)
    if (initialQuery && initialQuery.trim() && initialQuery !== submitted) {
      setQuery(initialQuery)
      setSubmitted(initialQuery)
      setMode('text')
    }
    const t = window.setTimeout(() => {
      if (mode === 'text') inputRef.current?.focus()
    }, 80)
    return () => window.clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialQuery])

  const runTextSearch = useCallback(
    async (rawQuery: string, forProvider: ImageSearchProvider) => {
      const q = rawQuery.trim()
      if (!q) {
        setResults([])
        setError(null)
        return
      }
      abortRef.current?.abort()
      const controller = new AbortController()
      abortRef.current = controller
      setLoading(true)
      setError(null)
      try {
        const res = await ipc.images.search({ query: q, provider: forProvider, limit: 30 })
        if (controller.signal.aborted) return
        if (!res.ok) {
          setResults([])
          setError(res.error ?? 'Search failed')
        } else {
          setResults(res.results)
          if (res.results.length === 0) {
            setError('No results. Try a different query or another provider.')
          }
        }
      } catch (e) {
        if (controller.signal.aborted) return
        setError((e as Error).message)
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    },
    []
  )

  const runImageSearch = useCallback(
    async (img: ImageInputState, forProvider: ImageSearchProvider) => {
      abortRef.current?.abort()
      const controller = new AbortController()
      abortRef.current = controller
      setLoading(true)
      setError(null)
      try {
        const res = await ipc.images.reverseSearch({
          imageUrl: img.remoteUrl,
          bytesBase64: img.bytesBase64,
          mime: img.mime,
          provider: forProvider,
          limit: 40
        })
        if (controller.signal.aborted) return
        if (!res.ok) {
          setResults([])
          setError(res.error ?? 'Reverse image search failed')
        } else {
          setResults(res.results)
          if (res.results.length === 0) {
            setError(
              'No visually similar images found. Try a clearer image or a different photo.'
            )
          }
        }
      } catch (e) {
        if (controller.signal.aborted) return
        setError((e as Error).message)
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    },
    []
  )

  useEffect(() => {
    if (!open) return
    if (mode === 'text' && submitted) {
      void runTextSearch(submitted, provider)
    } else if (mode === 'image' && submittedImage) {
      void runImageSearch(submittedImage, provider)
    }
  }, [open, mode, submitted, submittedImage, provider, runTextSearch, runImageSearch])

  function onSubmitText(e: React.FormEvent<HTMLFormElement>): void {
    e.preventDefault()
    setSubmitted(query.trim())
  }

  const clearImageInput = useCallback((): void => {
    setImageInput((prev) => {
      if (prev?.previewUrl?.startsWith('blob:')) {
        URL.revokeObjectURL(prev.previewUrl)
      }
      return null
    })
    setImageUrlInput('')
    setSubmittedImage(null)
    setResults([])
    setError(null)
  }, [])

  function switchMode(next: Mode): void {
    if (next === mode) return
    setMode(next)
    setError(null)
    setResults([])
    abortRef.current?.abort()
    if (next === 'text') {
      setSubmittedImage(null)
      window.setTimeout(() => inputRef.current?.focus(), 80)
    }
  }

  const handleFileSelected = useCallback(
    async (file: File): Promise<void> => {
      if (!file.type.startsWith('image/')) {
        toast.warn('Please pick an image file', file.type || 'unknown type')
        return
      }
      if (file.size > MAX_UPLOAD_BYTES) {
        toast.warn('File too large', 'Maximum size is 10 MB')
        return
      }
      try {
        const ab = await file.arrayBuffer()
        const bytes = new Uint8Array(ab)
        const b64 = bytesToBase64(bytes)
        const previewUrl = URL.createObjectURL(file)
        setImageInput((prev) => {
          if (prev?.previewUrl?.startsWith('blob:')) {
            URL.revokeObjectURL(prev.previewUrl)
          }
          return {
            previewUrl,
            bytesBase64: b64,
            mime: file.type || 'image/jpeg',
            filename: file.name
          }
        })
        setImageUrlInput('')
        setError(null)
      } catch (e) {
        toast.error('Could not read image file', (e as Error).message)
      }
    },
    []
  )

  function applyRemoteImageUrl(url: string): void {
    setImageInput((prev) => {
      if (prev?.previewUrl?.startsWith('blob:')) {
        URL.revokeObjectURL(prev.previewUrl)
      }
      return {
        previewUrl: url,
        remoteUrl: url,
        mime: 'image/jpeg',
        filename: url.split('/').pop()?.split('?')[0] || 'image'
      }
    })
    setError(null)
  }

  function applyImageUrl(): void {
    const url = imageUrlInput.trim()
    if (!url) return
    if (!/^https?:\/\//i.test(url)) {
      toast.warn('Use a URL that starts with http:// or https://')
      return
    }
    applyRemoteImageUrl(url)
  }

  function runImageInput(): void {
    if (!imageInput) {
      toast.warn('Pick an image or paste an image URL first')
      return
    }
    setSubmittedImage(imageInput)
  }

  function onDragOver(e: React.DragEvent<HTMLDivElement>): void {
    e.preventDefault()
    e.stopPropagation()
    if (!isDragOver) setIsDragOver(true)
  }

  function onDragLeave(e: React.DragEvent<HTMLDivElement>): void {
    e.preventDefault()
    e.stopPropagation()
    setIsDragOver(false)
  }

  async function onDrop(e: React.DragEvent<HTMLDivElement>): Promise<void> {
    e.preventDefault()
    e.stopPropagation()
    setIsDragOver(false)
    const file = e.dataTransfer.files?.[0]
    if (file) {
      await handleFileSelected(file)
      return
    }
    const url = e.dataTransfer.getData('text/uri-list') || e.dataTransfer.getData('text/plain')
    if (url && /^https?:\/\//i.test(url)) {
      setImageUrlInput(url)
      applyRemoteImageUrl(url)
    }
  }

  const insertImage = useCallback(
    async (result: ImageSearchResult): Promise<void> => {
      if (!editor || !activeTab) {
        toast.warn('Open a script to insert images')
        return
      }
      setInsertingId(result.id)
      try {
        const downloaded = await ipc.images.download({
          id: activeTab.id,
          url: result.url,
          sourceUrl: result.sourceUrl
        })
        editor
          .chain()
          .focus()
          .setImage({ src: downloaded.url, alt: result.alt ?? '' })
          .run()
        const author = result.author ? ` from ${result.author}` : ''
        toast.success('Image inserted', `${capitalize(result.source)}${author}`)
      } catch (e) {
        toast.error('Could not insert image', (e as Error).message)
      } finally {
        setInsertingId(null)
      }
    },
    [editor, activeTab]
  )

  const openExternal = useCallback((url: string | undefined): void => {
    if (!url) return
    void ipc.app.openExternal(url)
  }, [])

  const currentProvider = useMemo(() => PROVIDERS.find((p) => p.id === provider), [provider])

  const reverseHint =
    provider === 'cosmos'
      ? 'Find visually similar images. Drag any onto your script or open the source on Cosmos.'
      : provider === 'pinterest'
        ? 'Find visually similar pins and the boards that host them.'
        : 'Find visually similar high-res photos and where they appear online.'

  return {
    mode,
    provider,
    setProvider,
    query,
    setQuery,
    submitted,
    imageInput,
    imageUrlInput,
    setImageUrlInput,
    isDragOver,
    submittedImage,
    results,
    loading,
    error,
    insertingId,
    inputRef,
    fileInputRef,
    currentProvider,
    reverseHint,
    runTextSearch,
    runImageSearch,
    onSubmitText,
    clearImageInput,
    switchMode,
    handleFileSelected,
    applyImageUrl,
    runImageInput,
    onDragOver,
    onDragLeave,
    onDrop,
    insertImage,
    openExternal,
  }
}

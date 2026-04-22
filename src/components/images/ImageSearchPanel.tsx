import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import type { Editor } from '@tiptap/react'
import {
  Image as ImageIcon,
  Loader2,
  RefreshCcw,
  Search,
  X,
  ExternalLink,
  AlertCircle,
  Sparkles
} from 'lucide-react'
import { ipc } from '@/lib/ipc'
import { variants } from '@/lib/animations'
import { cn } from '@/lib/cn'
import { toast } from '@/store/toasts'
import { useTabsStore } from '@/store/tabs'
import { bytesToBase64 } from '@/lib/binary'
import { capitalize } from '@/lib/utils'
import type { ImageSearchProvider, ImageSearchResult } from '@shared/types'
import { ImageInputArea } from './ImageInputArea'
import { ModeToggle } from './ModeToggle'
import { ResultGrid } from './ResultGrid'
import { EmptyHint, ReverseHint, SkeletonGrid } from './Hints'
import { MAX_UPLOAD_BYTES, PROVIDERS, type ImageInputState, type Mode } from './types'

interface ImageSearchPanelProps {
  editor: Editor | null
  open: boolean
  initialQuery?: string | null
  onClose(): void
}

export function ImageSearchPanel({
  editor,
  open,
  initialQuery,
  onClose
}: ImageSearchPanelProps): JSX.Element {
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

  const stateRef = useRef({ submitted, mode })
  useEffect(() => {
    stateRef.current = { submitted, mode }
  }, [submitted, mode])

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
    let targetMode = stateRef.current.mode
    if (initialQuery && initialQuery.trim() && initialQuery !== stateRef.current.submitted) {
      setQuery(initialQuery)
      setSubmitted(initialQuery)
      setMode('text')
      targetMode = 'text'
    }
    const t = window.setTimeout(() => {
      if (targetMode === 'text') inputRef.current?.focus()
    }, 80)
    return () => window.clearTimeout(t)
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

  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          variants={variants.slideRight}
          initial="initial"
          animate="animate"
          exit="exit"
          transition={{ type: 'spring', stiffness: 280, damping: 30 }}
          className="absolute top-0 right-0 bottom-0 z-30 flex w-[460px] max-w-[80vw] flex-col glass border-l border-border"
        >
          <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
            <div className="flex items-center gap-2">
              <ImageIcon size={14} className="text-accent" />
              <h3 className="text-sm font-semibold text-text">Image Search</h3>
              {results.length > 0 && (
                <span className="rounded-full bg-surface-3 px-1.5 py-0.5 text-[10px] text-text-dim">
                  {results.length}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1">
              <ModeToggle mode={mode} onChange={switchMode} />
              <button
                onClick={onClose}
                className="rounded p-1 text-text-dim hover:bg-surface-3 hover:text-text"
                aria-label="Close image search"
              >
                <X size={14} />
              </button>
            </div>
          </div>

          <div className="border-b border-border px-3 pt-2">
            <div role="tablist" className="flex gap-1">
              {PROVIDERS.map((p) => (
                <button
                  key={p.id}
                  role="tab"
                  aria-selected={provider === p.id}
                  onClick={() => setProvider(p.id)}
                  className={cn(
                    'group relative rounded-t-md px-3 py-2 text-xs font-medium transition-colors',
                    provider === p.id
                      ? 'bg-surface-2/60 text-text'
                      : 'text-text-dim hover:bg-surface-3/50 hover:text-text'
                  )}
                >
                  {p.label}
                  {provider === p.id && (
                    <motion.span
                      layoutId="image-search-tab-underline"
                      className="absolute -bottom-px left-2 right-2 h-0.5 rounded-full bg-accent"
                      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                    />
                  )}
                </button>
              ))}
              <button
                onClick={() => openExternal(currentProvider?.searchUrl(submitted || ''))}
                disabled={!submitted && mode === 'text'}
                className="ml-auto self-center rounded px-2 py-1 text-[10px] text-text-mute hover:bg-surface-3 hover:text-text-dim disabled:opacity-30 flex items-center gap-1"
                title={`Open ${currentProvider?.label} in browser`}
              >
                <ExternalLink size={11} />
                Open
              </button>
            </div>
          </div>

          {mode === 'text' ? (
            <form
              onSubmit={onSubmitText}
              className="flex items-center gap-2 border-b border-border bg-surface-2/40 px-3 py-2"
            >
              <Search size={12} className="text-text-mute" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Search ${currentProvider?.label ?? 'images'}…`}
                className="flex-1 bg-transparent text-sm text-text outline-none placeholder:text-text-mute"
                autoComplete="off"
                spellCheck={false}
              />
              <button
                type="submit"
                disabled={!query.trim() || loading}
                className="flex h-7 items-center gap-1.5 rounded-md bg-accent/15 px-2.5 text-xs font-medium text-accent hover:bg-accent/25 disabled:opacity-40"
              >
                {loading ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />}
                Search
              </button>
            </form>
          ) : (
            <ImageInputArea
              imageInput={imageInput}
              imageUrlInput={imageUrlInput}
              isDragOver={isDragOver}
              loading={loading}
              fileInputRef={fileInputRef}
              providerLabel={currentProvider?.label ?? 'images'}
              onDragOver={onDragOver}
              onDragLeave={onDragLeave}
              onDrop={onDrop}
              onFilePicked={(file) => void handleFileSelected(file)}
              onUrlChange={setImageUrlInput}
              onApplyUrl={applyImageUrl}
              onClear={clearImageInput}
              onSubmit={runImageInput}
            />
          )}

          <div className="px-3 py-1.5 flex items-center justify-between text-[10px] uppercase tracking-wide text-text-mute">
            <span>{mode === 'text' ? currentProvider?.hint : reverseHint}</span>
            {mode === 'text' && submitted && (
              <button
                onClick={() => void runTextSearch(submitted, provider)}
                disabled={loading}
                className="flex items-center gap-1 rounded px-1.5 py-0.5 hover:bg-surface-3 hover:text-text-dim disabled:opacity-40"
              >
                <RefreshCcw size={10} />
                Refresh
              </button>
            )}
            {mode === 'image' && submittedImage && (
              <button
                onClick={() => void runImageSearch(submittedImage, provider)}
                disabled={loading}
                className="flex items-center gap-1 rounded px-1.5 py-0.5 hover:bg-surface-3 hover:text-text-dim disabled:opacity-40"
              >
                <RefreshCcw size={10} />
                Refresh
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto px-3 pb-3">
            {mode === 'text' && !submitted && <EmptyHint provider={currentProvider} />}
            {mode === 'image' && !submittedImage && !loading && results.length === 0 && (
              <ReverseHint provider={currentProvider} />
            )}

            {error && (
              <div className="mt-3 flex flex-col items-start gap-2 rounded-lg border border-warn/30 bg-warn/10 p-3 text-xs text-warn">
                <div className="flex items-center gap-2 text-warn">
                  <AlertCircle size={13} />
                  <span className="font-medium">{error}</span>
                </div>
                <p className="text-[11px] text-text-dim">
                  {mode === 'text'
                    ? 'Tip: switch to another provider above, or open the search externally.'
                    : 'Tip: try a sharper photo or paste a publicly-reachable image URL.'}
                </p>
                {mode === 'text' && submitted && (
                  <button
                    onClick={() => openExternal(currentProvider?.searchUrl(submitted))}
                    className="flex items-center gap-1 rounded bg-surface-3 px-2 py-1 text-[10px] text-text-dim hover:text-text"
                  >
                    <ExternalLink size={10} />
                    Open in {currentProvider?.label}
                  </button>
                )}
              </div>
            )}

            {loading && results.length === 0 && <SkeletonGrid />}

            {results.length > 0 && (
              <ResultGrid
                results={results}
                insertingId={insertingId}
                onInsert={insertImage}
                onOpenExternal={openExternal}
                showSourceBadge={mode === 'image'}
              />
            )}
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  )
}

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
import { variants } from '@/lib/animations'
import { cn } from '@/lib/cn'
import { ImageInputArea } from './ImageInputArea'
import { ModeToggle } from './ModeToggle'
import { ResultGrid } from './ResultGrid'
import { EmptyHint, ReverseHint, SkeletonGrid } from './Hints'
import { PROVIDERS } from './types'
import { useImageSearchPanel } from './useImageSearchPanel'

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
  const {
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
  } = useImageSearchPanel({ editor, open, initialQuery })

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

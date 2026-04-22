import { Camera, Loader2, Link2, Upload, X } from 'lucide-react'
import { cn } from '@/lib/cn'
import type { ImageInputState } from './types'

interface ImageInputAreaProps {
  imageInput: ImageInputState | null
  imageUrlInput: string
  isDragOver: boolean
  loading: boolean
  providerLabel: string
  fileInputRef: React.MutableRefObject<HTMLInputElement | null>
  onDragOver(e: React.DragEvent<HTMLDivElement>): void
  onDragLeave(e: React.DragEvent<HTMLDivElement>): void
  onDrop(e: React.DragEvent<HTMLDivElement>): void
  onFilePicked(file: File): void
  onUrlChange(v: string): void
  onApplyUrl(): void
  onClear(): void
  onSubmit(): void
}

function ImagePreview({ imageInput, onClear }: { imageInput: ImageInputState; onClear: () => void }) {
  return (
    <div className="flex items-center gap-3 p-2">
      <img
        src={imageInput.previewUrl}
        alt={imageInput.filename}
        className="h-14 w-14 rounded-md object-cover ring-1 ring-border/60"
        onError={(e) => {
          e.currentTarget.style.opacity = '0.4'
        }}
      />
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs text-text">{imageInput.filename}</p>
        <p className="text-[10px] text-text-mute">
          {imageInput.remoteUrl
            ? 'Remote URL'
            : imageInput.bytesBase64
              ? `${((imageInput.bytesBase64.length * 0.75) / 1024).toFixed(0)} KB · uploaded`
              : ''}
        </p>
      </div>
      <button
        type="button"
        onClick={onClear}
        className="rounded p-1 text-text-mute hover:bg-surface-3 hover:text-text"
        title="Clear image"
      >
        <X size={12} />
      </button>
    </div>
  )
}

function EmptyDropzone({ onUploadClick }: { onUploadClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onUploadClick}
      className="flex w-full flex-col items-center justify-center gap-1.5 px-3 py-4 text-center"
    >
      <Upload size={18} className="text-text-mute" />
      <p className="text-xs text-text-dim">
        Drop an image, paste a URL below, or click to upload
      </p>
      <p className="text-[10px] text-text-mute">PNG, JPG, WebP, GIF · max 10 MB</p>
    </button>
  )
}

function ImageUrlInputArea({
  imageUrlInput,
  onUrlChange,
  onApplyUrl
}: {
  imageUrlInput: string
  onUrlChange: (v: string) => void
  onApplyUrl: () => void
}) {
  return (
    <div className="flex items-center gap-1.5">
      <Link2 size={12} className="text-text-mute shrink-0" />
      <input
        type="url"
        value={imageUrlInput}
        onChange={(e) => onUrlChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            onApplyUrl()
          }
        }}
        placeholder="…or paste a public image URL"
        className="flex-1 rounded bg-surface-1/70 px-2 py-1 text-[12px] text-text outline-none ring-1 ring-border/60 placeholder:text-text-mute focus:ring-accent/50"
      />
      <button
        type="button"
        onClick={onApplyUrl}
        disabled={!imageUrlInput.trim()}
        className="rounded bg-surface-3/80 px-2 py-1 text-[10px] font-medium text-text-dim hover:bg-surface-3 hover:text-text disabled:opacity-40"
        title="Use this URL"
      >
        Use
      </button>
    </div>
  )
}

function ImageSubmitButton({
  imageInput,
  loading,
  providerLabel,
  onSubmit
}: {
  imageInput: ImageInputState | null
  loading: boolean
  providerLabel: string
  onSubmit: () => void
}) {
  return (
    <div className="flex justify-end">
      <button
        type="button"
        onClick={onSubmit}
        disabled={!imageInput || loading}
        className="flex h-7 items-center gap-1.5 rounded-md bg-accent/15 px-2.5 text-xs font-medium text-accent hover:bg-accent/25 disabled:opacity-40"
        title={`Find similar images on ${providerLabel}`}
      >
        {loading ? <Loader2 size={12} className="animate-spin" /> : <Camera size={12} />}
        Find similar
      </button>
    </div>
  )
}

export function ImageInputArea({
  imageInput,
  imageUrlInput,
  isDragOver,
  loading,
  providerLabel,
  fileInputRef,
  onDragOver,
  onDragLeave,
  onDrop,
  onFilePicked,
  onUrlChange,
  onApplyUrl,
  onClear,
  onSubmit
}: ImageInputAreaProps): JSX.Element {
  return (
    <div className="border-b border-border bg-surface-2/40 px-3 py-2 space-y-2">
      <div
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        className={cn(
          'relative rounded-md border border-dashed transition-colors',
          isDragOver
            ? 'border-accent/70 bg-accent/10'
            : 'border-border/70 bg-surface-1/40 hover:border-border'
        )}
      >
        {imageInput ? (
          <ImagePreview imageInput={imageInput} onClear={onClear} />
        ) : (
          <EmptyDropzone onUploadClick={() => fileInputRef.current?.click()} />
        )}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) onFilePicked(f)
            e.target.value = ''
          }}
        />
      </div>

      <ImageUrlInputArea
        imageUrlInput={imageUrlInput}
        onUrlChange={onUrlChange}
        onApplyUrl={onApplyUrl}
      />

      <ImageSubmitButton
        imageInput={imageInput}
        loading={loading}
        providerLabel={providerLabel}
        onSubmit={onSubmit}
      />
    </div>
  )
}

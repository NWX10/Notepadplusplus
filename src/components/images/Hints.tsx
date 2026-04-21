import { Camera, Search } from 'lucide-react'
import type { ProviderConfig } from './types'

export function EmptyHint({ provider }: { provider?: ProviderConfig }): JSX.Element {
  return (
    <div className="mt-6 flex flex-col items-center gap-3 px-4 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-accent/10 text-accent">
        <Search size={20} />
      </div>
      <h4 className="text-sm font-medium text-text">Find inspiration from {provider?.label}</h4>
      <p className="max-w-[280px] text-xs leading-relaxed text-text-dim">
        Type a query above to fetch images. Click any result to download it locally and insert it
        into your script.
      </p>
      <p className="text-[10px] text-text-mute">
        Tip: switch to <span className="text-text-dim">Image</span> mode in the top-right to find
        visually similar images using a photo or URL.
      </p>
    </div>
  )
}

export function ReverseHint({ provider }: { provider?: ProviderConfig }): JSX.Element {
  return (
    <div className="mt-6 flex flex-col items-center gap-3 px-4 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-accent/10 text-accent">
        <Camera size={20} />
      </div>
      <h4 className="text-sm font-medium text-text">Search by image on {provider?.label}</h4>
      <p className="max-w-[300px] text-xs leading-relaxed text-text-dim">
        Drop an inspiration photo above (or paste an image URL) to discover visually similar images
        across the web — perfect for moodboarding.
      </p>
      <p className="text-[10px] text-text-mute">
        Uploads are sent to a temporary anonymous host (1h expiry) so the search engine can fetch
        them. Your file never touches our servers.
      </p>
    </div>
  )
}

export function SkeletonGrid(): JSX.Element {
  const heights = [160, 220, 140, 200, 180, 240, 150, 190]
  return (
    <div className="mt-3 columns-2 gap-2 [column-fill:_balance]">
      {heights.map((h, i) => (
        <div
          key={i}
          className="mb-2 break-inside-avoid overflow-hidden rounded-lg bg-surface-2/60"
          style={{ height: h }}
        >
          <div className="h-full w-full animate-shimmer bg-[linear-gradient(110deg,rgba(255,255,255,0.02)_8%,rgba(255,255,255,0.06)_18%,rgba(255,255,255,0.02)_33%)] bg-[length:200%_100%]" />
        </div>
      ))}
    </div>
  )
}

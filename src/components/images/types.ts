import type { ImageSearchProvider } from '@shared/types'

export type Mode = 'text' | 'image'

export interface ProviderConfig {
  id: ImageSearchProvider
  label: string
  hint: string
  homepage: string
  searchUrl(query: string): string
}

export interface ImageInputState {
  /** Object URL of the file (for the in-app preview); cleared on reset. */
  previewUrl: string
  /** Base64 contents — only set when the user picks a local file. */
  bytesBase64?: string
  /** MIME type for the file. */
  mime: string
  /** When the source is a remote URL, we keep it here. */
  remoteUrl?: string
  filename: string
}

export const PROVIDERS: ProviderConfig[] = [
  {
    id: 'pinterest',
    label: 'Pinterest',
    hint: 'Aesthetic boards & inspiration',
    homepage: 'https://www.pinterest.com/',
    searchUrl: (q) => `https://www.pinterest.com/search/pins/?q=${encodeURIComponent(q)}`
  },
  {
    id: 'cosmos',
    label: 'Cosmos',
    hint: 'Curated visual references',
    homepage: 'https://www.cosmos.so/',
    searchUrl: (q) => `https://www.cosmos.so/search?q=${encodeURIComponent(q)}`
  },
  {
    id: 'unsplash',
    label: 'Unsplash',
    hint: 'Free high-resolution photos',
    homepage: 'https://unsplash.com/',
    searchUrl: (q) => `https://unsplash.com/s/photos/${encodeURIComponent(q)}`
  }
]

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024

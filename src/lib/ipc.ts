import type { IpcApi } from '@shared/types'
import browserApi from './browserFallback'

type AnyApi = Record<string, unknown>

function isObject(value: unknown): value is AnyApi {
  return typeof value === 'object' && value !== null
}

function getWindowApi(): Partial<IpcApi> | null {
  if (typeof window === 'undefined') return null
  const win = window as unknown as { api?: Partial<IpcApi> }
  return win.api ?? null
}

function mergeNamespace<T extends Record<string, unknown>>(
  fallback: T,
  override: unknown
): T {
  if (!isObject(override)) return fallback
  const out = { ...fallback } as Record<string, unknown>
  for (const key of Object.keys(override)) {
    const value = (override as Record<string, unknown>)[key]
    if (typeof value === 'function') out[key] = value
  }
  return out as T
}

function buildIpc(): IpcApi {
  const api = getWindowApi()
  if (!api) return browserApi

  const merged: IpcApi = {
    library: mergeNamespace(browserApi.library, api.library),
    files: mergeNamespace(browserApi.files, api.files),
    clipboard: mergeNamespace(browserApi.clipboard, api.clipboard),
    settings: mergeNamespace(browserApi.settings, api.settings),
    app: mergeNamespace(browserApi.app, api.app),
    media: mergeNamespace(browserApi.media, api.media),
    images: mergeNamespace(browserApi.images, api.images),
    pdf: mergeNamespace(browserApi.pdf, api.pdf)
  }
  return merged
}

export const ipc: IpcApi = buildIpc()

export const isDesktop: boolean =
  typeof window !== 'undefined' && Boolean((window as unknown as { api?: unknown }).api)

import { app } from 'electron'
import { promises as fs } from 'node:fs'
import { join } from 'node:path'

let cachedRoot: string | null = null

export function getDefaultLibraryRoot(): string {
  return join(app.getPath('userData'), 'library')
}

export async function ensureLibraryRoot(custom?: string | null): Promise<string> {
  const root = custom && custom.trim().length > 0 ? custom : getDefaultLibraryRoot()
  await fs.mkdir(root, { recursive: true })
  await fs.mkdir(join(root, '_meta'), { recursive: true })
  cachedRoot = root
  return root
}

export function getLibraryRoot(): string {
  if (!cachedRoot) {
    cachedRoot = getDefaultLibraryRoot()
  }
  return cachedRoot
}

export function setLibraryRoot(path: string): void {
  cachedRoot = path
}

export function getScriptDir(id: string): string {
  return join(getLibraryRoot(), id)
}

export function getScriptDocPath(id: string): string {
  return join(getScriptDir(id), 'doc.json')
}

export function getScriptMetaPath(id: string): string {
  return join(getScriptDir(id), 'meta.json')
}

export function getScriptOverlayPath(id: string): string {
  return join(getScriptDir(id), 'drawings', 'overlay.json')
}

export function getScriptAssetsDir(id: string): string {
  return join(getScriptDir(id), 'assets')
}

export function getFoldersIndexPath(): string {
  return join(getLibraryRoot(), '_meta', 'folders.json')
}

export function getScriptPdfPath(id: string): string {
  return join(getScriptDir(id), 'original.pdf')
}

export function getScriptPdfAnnotationsPath(id: string): string {
  return join(getScriptDir(id), 'pdf-annotations.json')
}

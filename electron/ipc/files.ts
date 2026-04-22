import { ipcMain, dialog, app } from 'electron'
import { promises as fs } from 'node:fs'
import { basename, extname, join } from 'node:path'
import { CHANNELS } from '../../src/shared/channels'
import {
  getScriptAssetsDir,
  getScriptDir,
  getScriptDocPath,
  getScriptMetaPath,
  getScriptOverlayPath
} from './paths'
import {
  buildAssetUrl,
  pathToAssetUrl,
  rewriteLegacyAssetUrls
} from '../main/assetProtocol'
import type { OverlayDoc, SaveAssetResult, ScriptDoc, ScriptId, ScriptMeta } from '../../src/shared/types'
import { plainTextWordCount } from '../../src/shared/wordCount'

async function readJson<T>(path: string): Promise<T | null> {
  try {
    const text = await fs.readFile(path, 'utf8')
    return JSON.parse(text) as T
  } catch {
    return null
  }
}

async function writeJson(path: string, data: unknown): Promise<void> {
  await fs.mkdir(join(path, '..'), { recursive: true })
  await fs.writeFile(path, JSON.stringify(data, null, 2), 'utf8')
}

export async function saveAssetForScript(input: {
  id: ScriptId
  bytesBase64: string
  ext: string
}): Promise<SaveAssetResult> {
  const dir = getScriptAssetsDir(input.id)
  await fs.mkdir(dir, { recursive: true })
  const safeExt = input.ext.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6) || 'png'
  const filename = `img-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${safeExt}`
  const fullPath = join(dir, filename)
  const buffer = Buffer.from(input.bytesBase64, 'base64')
  await fs.writeFile(fullPath, buffer)
  return {
    filename,
    bytes: buffer.byteLength,
    url: buildAssetUrl(input.id, filename)
  }
}

export function registerFileHandlers(): void {
  ipcMain.handle(
    CHANNELS.files.readScript,
    async (_event, input: { id: ScriptId }): Promise<ScriptDoc> => {
      const meta = await readJson<ScriptMeta>(getScriptMetaPath(input.id))
      if (!meta) throw new Error('Script meta not found')
      const rawContent = (await readJson<unknown>(getScriptDocPath(input.id))) ?? {
        type: 'doc',
        content: [{ type: 'paragraph' }]
      }
      const content = rewriteLegacyAssetUrls(rawContent)
      const overlay = await readJson<OverlayDoc>(getScriptOverlayPath(input.id))
      return { id: input.id, meta, content, overlay }
    }
  )

  ipcMain.handle(
    CHANNELS.files.writeScript,
    async (
      _event,
      input: { id: ScriptId; content: unknown; meta?: Partial<ScriptMeta> }
    ): Promise<ScriptMeta> => {
      const existing = await readJson<ScriptMeta>(getScriptMetaPath(input.id))
      if (!existing) throw new Error('Script meta not found')
      const merged: ScriptMeta = {
        ...existing,
        ...input.meta,
        id: existing.id,
        updatedAt: Date.now(),
        wordCount: plainTextWordCount(input.content)
      }
      await fs.mkdir(getScriptDir(input.id), { recursive: true })
      await writeJson(getScriptDocPath(input.id), input.content)
      await writeJson(getScriptMetaPath(input.id), merged)
      return merged
    }
  )

  ipcMain.handle(
    CHANNELS.files.writeOverlay,
    async (
      _event,
      input: { id: ScriptId; overlay: OverlayDoc | null }
    ): Promise<void> => {
      if (input.overlay === null) {
        try {
          await fs.unlink(getScriptOverlayPath(input.id))
        } catch {
          // ignore
        }
        return
      }
      await writeJson(getScriptOverlayPath(input.id), input.overlay)
    }
  )

  ipcMain.handle(
    CHANNELS.files.saveAsset,
    async (
      _event,
      input: { id: ScriptId; bytesBase64: string; ext: string }
    ): Promise<SaveAssetResult> => {
      return saveAssetForScript(input)
    }
  )

  ipcMain.handle(
    CHANNELS.files.listAssets,
    async (_event, input: { id: ScriptId }): Promise<SaveAssetResult[]> => {
      const dir = getScriptAssetsDir(input.id)
      try {
        const entries = await fs.readdir(dir)
        const results = await Promise.all(
          entries.map(async (name) => {
            const full = join(dir, name)
            const stat = await fs.stat(full)
            if (stat.isFile()) {
              return {
                filename: name,
                bytes: stat.size,
                url: pathToAssetUrl(full)
              } as SaveAssetResult
            }
            return null
          })
        )
        return results.filter((item): item is SaveAssetResult => item !== null)
      } catch {
        return []
      }
    }
  )

  ipcMain.handle(
    CHANNELS.files.exportScript,
    async (
      _event,
      input: {
        id: ScriptId
        format: 'md' | 'txt' | 'html'
        contents: string
        defaultName?: string
      }
    ): Promise<{ savedTo: string } | null> => {
      const ext = input.format
      const filterName =
        input.format === 'md' ? 'Markdown' : input.format === 'html' ? 'HTML' : 'Plain text'
      const safeName = (input.defaultName || 'script').replace(/[\\/:*?"<>|]/g, '-')
      const result = await dialog.showSaveDialog({
        title: `Export as ${filterName}`,
        defaultPath: join(app.getPath('documents'), `${safeName}.${ext}`),
        filters: [
          { name: filterName, extensions: [ext] },
          { name: 'All files', extensions: ['*'] }
        ]
      })
      if (result.canceled || !result.filePath) return null
      await fs.writeFile(result.filePath, input.contents, 'utf8')
      return { savedTo: result.filePath }
    }
  )

  ipcMain.handle(
    CHANNELS.files.importScript,
    async (): Promise<{ title: string; content: string; format: 'md' | 'txt' | 'html' } | null> => {
      const result = await dialog.showOpenDialog({
        title: 'Import script',
        properties: ['openFile'],
        filters: [
          { name: 'Text', extensions: ['md', 'markdown', 'txt', 'html', 'htm'] },
          { name: 'All files', extensions: ['*'] }
        ]
      })
      if (result.canceled || result.filePaths.length === 0) return null
      const path = result.filePaths[0]
      const content = await fs.readFile(path, 'utf8')
      const ext = extname(path).toLowerCase().slice(1)
      const format: 'md' | 'txt' | 'html' =
        ext === 'md' || ext === 'markdown'
          ? 'md'
          : ext === 'html' || ext === 'htm'
            ? 'html'
            : 'txt'
      const title = basename(path, extname(path))
      return { title, content, format }
    }
  )

  ipcMain.handle(
    CHANNELS.files.saveImage,
    async (
      _event,
      input: { defaultName: string; bytesBase64: string }
    ): Promise<{ savedTo: string } | null> => {
      const safeName = input.defaultName.replace(/[\\/:*?"<>|]/g, '-')
      const result = await dialog.showSaveDialog({
        title: 'Save image',
        defaultPath: join(app.getPath('pictures'), safeName),
        filters: [{ name: 'PNG', extensions: ['png'] }]
      })
      if (result.canceled || !result.filePath) return null
      const buffer = Buffer.from(input.bytesBase64, 'base64')
      await fs.writeFile(result.filePath, buffer)
      return { savedTo: result.filePath }
    }
  )
}

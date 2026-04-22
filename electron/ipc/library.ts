import { ipcMain, shell } from 'electron'
import { promises as fs } from 'node:fs'
import { join } from 'node:path'
import { CHANNELS } from '../../src/shared/channels'
import {
  ensureLibraryRoot,
  getFoldersIndexPath,
  getLibraryRoot,
  getScriptAssetsDir,
  getScriptDir,
  getScriptDocPath,
  getScriptMetaPath
} from './paths'
import type { FolderMeta, LibraryIndex, ScriptId, ScriptMeta } from '../../src/shared/types'

function generateId(): string {
  const time = Date.now().toString(36)
  const rand = Math.random().toString(36).slice(2, 8)
  return `${time}-${rand}`
}

async function readFolders(): Promise<FolderMeta[]> {
  try {
    const text = await fs.readFile(getFoldersIndexPath(), 'utf8')
    const parsed = JSON.parse(text)
    if (Array.isArray(parsed)) return parsed
    return []
  } catch {
    return []
  }
}

async function writeFolders(folders: FolderMeta[]): Promise<void> {
  await fs.mkdir(join(getLibraryRoot(), '_meta'), { recursive: true })
  await fs.writeFile(getFoldersIndexPath(), JSON.stringify(folders, null, 2), 'utf8')
}

async function listScriptIds(): Promise<string[]> {
  await ensureLibraryRoot(getLibraryRoot())
  const entries = await fs.readdir(getLibraryRoot(), { withFileTypes: true })
  return entries.filter((e) => e.isDirectory() && !e.name.startsWith('_')).map((e) => e.name)
}

async function readScriptMeta(id: string): Promise<ScriptMeta | null> {
  try {
    const text = await fs.readFile(getScriptMetaPath(id), 'utf8')
    return JSON.parse(text) as ScriptMeta
  } catch {
    return null
  }
}

async function writeScriptMeta(meta: ScriptMeta): Promise<void> {
  await fs.mkdir(getScriptDir(meta.id), { recursive: true })
  await fs.writeFile(getScriptMetaPath(meta.id), JSON.stringify(meta, null, 2), 'utf8')
}

async function rmRecursive(path: string): Promise<void> {
  await fs.rm(path, { recursive: true, force: true })
}

const SCRIPT_META_IO_CHUNK_SIZE = 100

export function registerLibraryHandlers(): void {
  ipcMain.handle(CHANNELS.library.list, async (): Promise<LibraryIndex> => {
    const folders = await readFolders()
    const ids = await listScriptIds()

    // Chunk reading scripts to prevent EMFILE (too many open files) on large libraries
    const scripts: ScriptMeta[] = []

    for (let i = 0; i < ids.length; i += SCRIPT_META_IO_CHUNK_SIZE) {
      const chunk = ids.slice(i, i + SCRIPT_META_IO_CHUNK_SIZE)
      const metaResults = await Promise.all(chunk.map((id) => readScriptMeta(id)))
      scripts.push(...metaResults.filter((meta): meta is ScriptMeta => meta !== null))
    }
    scripts.sort((a, b) => b.updatedAt - a.updatedAt)
    return { folders, scripts }
  })

  ipcMain.handle(
    CHANNELS.library.createScript,
    async (_event, input: { title?: string; folderId?: string | null }): Promise<ScriptMeta> => {
      const id = generateId()
      const now = Date.now()
      const meta: ScriptMeta = {
        id,
        title: input.title?.trim() || 'Untitled Script',
        folderId: input.folderId ?? null,
        createdAt: now,
        updatedAt: now,
        language: 'auto',
        wordCount: 0
      }
      await fs.mkdir(getScriptDir(id), { recursive: true })
      await fs.mkdir(getScriptAssetsDir(id), { recursive: true })
      await fs.mkdir(join(getScriptDir(id), 'drawings'), { recursive: true })
      await fs.writeFile(
        getScriptDocPath(id),
        JSON.stringify({ type: 'doc', content: [{ type: 'paragraph' }] }, null, 2),
        'utf8'
      )
      await writeScriptMeta(meta)
      return meta
    }
  )

  ipcMain.handle(
    CHANNELS.library.renameScript,
    async (_event, input: { id: ScriptId; title: string }): Promise<ScriptMeta> => {
      const meta = await readScriptMeta(input.id)
      if (!meta) throw new Error('Script not found')
      meta.title = input.title.trim() || 'Untitled Script'
      meta.updatedAt = Date.now()
      await writeScriptMeta(meta)
      return meta
    }
  )

  ipcMain.handle(
    CHANNELS.library.deleteScript,
    async (_event, input: { id: ScriptId }): Promise<void> => {
      await rmRecursive(getScriptDir(input.id))
    }
  )

  ipcMain.handle(
    CHANNELS.library.moveScript,
    async (_event, input: { id: ScriptId; folderId: string | null }): Promise<ScriptMeta> => {
      const meta = await readScriptMeta(input.id)
      if (!meta) throw new Error('Script not found')
      meta.folderId = input.folderId
      meta.updatedAt = Date.now()
      await writeScriptMeta(meta)
      return meta
    }
  )

  ipcMain.handle(
    CHANNELS.library.createFolder,
    async (_event, input: { name: string; parentId?: string | null }): Promise<FolderMeta> => {
      const folders = await readFolders()
      const folder: FolderMeta = {
        id: generateId(),
        name: input.name.trim() || 'New Folder',
        parentId: input.parentId ?? null,
        createdAt: Date.now()
      }
      folders.push(folder)
      await writeFolders(folders)
      return folder
    }
  )

  ipcMain.handle(
    CHANNELS.library.renameFolder,
    async (_event, input: { id: string; name: string }): Promise<FolderMeta> => {
      const folders = await readFolders()
      const folder = folders.find((f) => f.id === input.id)
      if (!folder) throw new Error('Folder not found')
      folder.name = input.name.trim() || folder.name
      await writeFolders(folders)
      return folder
    }
  )

  ipcMain.handle(
    CHANNELS.library.deleteFolder,
    async (_event, input: { id: string }): Promise<void> => {
      const folders = await readFolders()
      const next = folders.filter((f) => f.id !== input.id)
      await writeFolders(next)
      const ids = await listScriptIds()

      // Chunk writing scripts to prevent EMFILE
      for (let i = 0; i < ids.length; i += SCRIPT_META_IO_CHUNK_SIZE) {
        const chunk = ids.slice(i, i + SCRIPT_META_IO_CHUNK_SIZE)
        await Promise.all(
          chunk.map(async (id) => {
            const meta = await readScriptMeta(id)
            if (meta && meta.folderId === input.id) {
              meta.folderId = null
              await writeScriptMeta(meta)
            }
          })
        )
      }
    }
  )

  ipcMain.handle(CHANNELS.library.revealLibrary, async (): Promise<void> => {
    await shell.openPath(getLibraryRoot())
  })
}

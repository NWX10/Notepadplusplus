import { ipcMain, clipboard } from 'electron'
import { promises as fs } from 'node:fs'
import { join } from 'node:path'
import { CHANNELS } from '../../src/shared/channels'
import { getScriptAssetsDir } from './paths'
import { buildAssetUrl } from '../main/assetProtocol'
import type { SaveAssetResult, ScriptId } from '../../src/shared/types'

export function registerClipboardHandlers(): void {
  ipcMain.handle(
    CHANNELS.clipboard.readImage,
    async (_event, input: { id: ScriptId }): Promise<SaveAssetResult | null> => {
      const image = clipboard.readImage()
      if (image.isEmpty()) return null
      const dir = getScriptAssetsDir(input.id)
      await fs.mkdir(dir, { recursive: true })
      const buffer = image.toPNG()
      const filename = `clipboard-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.png`
      const fullPath = join(dir, filename)
      await fs.writeFile(fullPath, buffer)
      return {
        filename,
        bytes: buffer.byteLength,
        url: buildAssetUrl(input.id, filename)
      }
    }
  )
}

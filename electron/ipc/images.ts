import { ipcMain } from 'electron'
import { CHANNELS } from '../../src/shared/channels'
import type {
  ImageSearchProvider,
  ImageSearchResponse,
  ReverseImageSearchResponse,
  SaveAssetResult,
  ScriptId
} from '../../src/shared/types'
import { searchImages, downloadImage, reverseImageSearch } from '../services/imageSearch'
import { saveAssetForScript } from './files'

export function registerImageHandlers(): void {
  ipcMain.handle(
    CHANNELS.images.search,
    async (
      _event,
      input: { query: string; provider: ImageSearchProvider; limit?: number }
    ): Promise<ImageSearchResponse> => {
      return searchImages(input)
    }
  )

  ipcMain.handle(
    CHANNELS.images.reverseSearch,
    async (
      _event,
      input: {
        imageUrl?: string
        bytesBase64?: string
        mime?: string
        provider?: ImageSearchProvider
        limit?: number
      }
    ): Promise<ReverseImageSearchResponse> => {
      return reverseImageSearch(input)
    }
  )

  ipcMain.handle(
    CHANNELS.images.download,
    async (
      _event,
      input: { id: ScriptId; url: string; sourceUrl?: string }
    ): Promise<SaveAssetResult> => {
      const downloaded = await downloadImage({ url: input.url, referer: input.sourceUrl })
      return saveAssetForScript({
        id: input.id,
        bytesBase64: downloaded.bytesBase64,
        ext: downloaded.ext
      })
    }
  )
}

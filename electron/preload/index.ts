import { contextBridge, ipcRenderer } from 'electron'
import { CHANNELS } from '../../src/shared/channels'
import type { IpcApi } from '../../src/shared/types'

const api: IpcApi = {
  library: {
    list: () => ipcRenderer.invoke(CHANNELS.library.list),
    createScript: (input) => ipcRenderer.invoke(CHANNELS.library.createScript, input),
    renameScript: (input) => ipcRenderer.invoke(CHANNELS.library.renameScript, input),
    deleteScript: (input) => ipcRenderer.invoke(CHANNELS.library.deleteScript, input),
    moveScript: (input) => ipcRenderer.invoke(CHANNELS.library.moveScript, input),
    createFolder: (input) => ipcRenderer.invoke(CHANNELS.library.createFolder, input),
    renameFolder: (input) => ipcRenderer.invoke(CHANNELS.library.renameFolder, input),
    deleteFolder: (input) => ipcRenderer.invoke(CHANNELS.library.deleteFolder, input),
    revealLibrary: () => ipcRenderer.invoke(CHANNELS.library.revealLibrary)
  },
  files: {
    readScript: (input) => ipcRenderer.invoke(CHANNELS.files.readScript, input),
    writeScript: (input) => ipcRenderer.invoke(CHANNELS.files.writeScript, input),
    writeOverlay: (input) => ipcRenderer.invoke(CHANNELS.files.writeOverlay, input),
    saveAsset: (input) => ipcRenderer.invoke(CHANNELS.files.saveAsset, input),
    listAssets: (input) => ipcRenderer.invoke(CHANNELS.files.listAssets, input),
    exportScript: (input) => ipcRenderer.invoke(CHANNELS.files.exportScript, input),
    importScript: () => ipcRenderer.invoke(CHANNELS.files.importScript),
    saveImage: (input) => ipcRenderer.invoke(CHANNELS.files.saveImage, input)
  },
  clipboard: {
    readImage: (input) => ipcRenderer.invoke(CHANNELS.clipboard.readImage, input)
  },
  settings: {
    get: () => ipcRenderer.invoke(CHANNELS.settings.get),
    set: (input) => ipcRenderer.invoke(CHANNELS.settings.set, input),
    pickLibraryFolder: () => ipcRenderer.invoke(CHANNELS.settings.pickLibraryFolder)
  },
  app: {
    openExternal: (url) => ipcRenderer.invoke(CHANNELS.app.openExternal, url),
    minimize: () => ipcRenderer.invoke(CHANNELS.app.minimize),
    maximizeToggle: () => ipcRenderer.invoke(CHANNELS.app.maximizeToggle),
    close: () => ipcRenderer.invoke(CHANNELS.app.close),
    isMaximized: () => ipcRenderer.invoke(CHANNELS.app.isMaximized)
  },
  media: {
    command: (action) => ipcRenderer.invoke(CHANNELS.media.command, action),
    getStatus: () => ipcRenderer.invoke(CHANNELS.media.getStatus)
  },
  images: {
    search: (input) => ipcRenderer.invoke(CHANNELS.images.search, input),
    reverseSearch: (input) => ipcRenderer.invoke(CHANNELS.images.reverseSearch, input),
    download: (input) => ipcRenderer.invoke(CHANNELS.images.download, input)
  },
  pdf: {
    importFromDisk: (input) => ipcRenderer.invoke(CHANNELS.pdf.importFromDisk, input),
    importFromBytes: (input) => ipcRenderer.invoke(CHANNELS.pdf.importFromBytes, input),
    createBlank: (input) => ipcRenderer.invoke(CHANNELS.pdf.createBlank, input),
    read: (input) => ipcRenderer.invoke(CHANNELS.pdf.read, input),
    writeAnnotations: (input) => ipcRenderer.invoke(CHANNELS.pdf.writeAnnotations, input),
    addPage: (input) => ipcRenderer.invoke(CHANNELS.pdf.addPage, input),
    deletePage: (input) => ipcRenderer.invoke(CHANNELS.pdf.deletePage, input),
    movePage: (input) => ipcRenderer.invoke(CHANNELS.pdf.movePage, input),
    exportFlattened: (input) => ipcRenderer.invoke(CHANNELS.pdf.exportFlattened, input)
  }
}

try {
  contextBridge.exposeInMainWorld('api', api)
} catch (error) {
  console.error('preload exposeInMainWorld failed:', error)
}

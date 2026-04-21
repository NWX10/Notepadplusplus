export const CHANNELS = {
  library: {
    list: 'library:list',
    createScript: 'library:createScript',
    renameScript: 'library:renameScript',
    deleteScript: 'library:deleteScript',
    moveScript: 'library:moveScript',
    createFolder: 'library:createFolder',
    renameFolder: 'library:renameFolder',
    deleteFolder: 'library:deleteFolder',
    revealLibrary: 'library:revealLibrary'
  },
  files: {
    readScript: 'files:readScript',
    writeScript: 'files:writeScript',
    writeOverlay: 'files:writeOverlay',
    saveAsset: 'files:saveAsset',
    listAssets: 'files:listAssets',
    exportScript: 'files:exportScript',
    importScript: 'files:importScript',
    saveImage: 'files:saveImage'
  },
  clipboard: {
    readImage: 'clipboard:readImage'
  },
  settings: {
    get: 'settings:get',
    set: 'settings:set',
    pickLibraryFolder: 'settings:pickLibraryFolder'
  },
  app: {
    openExternal: 'app:openExternal',
    minimize: 'app:minimize',
    maximizeToggle: 'app:maximizeToggle',
    close: 'app:close',
    isMaximized: 'app:isMaximized'
  },
  media: {
    command: 'media:command',
    getStatus: 'media:getStatus'
  },
  images: {
    search: 'images:search',
    reverseSearch: 'images:reverseSearch',
    download: 'images:download'
  },
  pdf: {
    importFromDisk: 'pdf:importFromDisk',
    importFromBytes: 'pdf:importFromBytes',
    createBlank: 'pdf:createBlank',
    read: 'pdf:read',
    writeAnnotations: 'pdf:writeAnnotations',
    addPage: 'pdf:addPage',
    deletePage: 'pdf:deletePage',
    movePage: 'pdf:movePage',
    exportFlattened: 'pdf:exportFlattened'
  }
} as const

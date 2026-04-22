import { app, BrowserWindow, shell, ipcMain, session } from 'electron'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { CHANNELS } from '../../src/shared/channels'
import { registerLibraryHandlers } from '../ipc/library'
import { registerFileHandlers } from '../ipc/files'
import { registerClipboardHandlers } from '../ipc/clipboard'
import { registerSettingsHandlers, getSettings } from '../ipc/settings'
import { registerMediaHandlers, shutdownMediaController } from '../ipc/media'
import { registerImageHandlers } from '../ipc/images'
import { registerPdfHandlers } from '../ipc/pdf'
import { ensureLibraryRoot } from '../ipc/paths'
import {
  registerAssetSchemeAsPrivileged,
  registerAssetProtocolHandler
} from './assetProtocol'
import { isDevBuild, log } from './logger'

registerAssetSchemeAsPrivileged()

let mainWindow: BrowserWindow | null = null

async function validateAndOpenExternal(url: string): Promise<void> {
  try {
    const parsedUrl = new URL(url)
    if (['http:', 'https:'].includes(parsedUrl.protocol)) {
      await shell.openExternal(url)
    } else {
      log.warn('security', `Blocked attempt to open external URL with invalid protocol: ${url}`)
    }
  } catch (e) {
    log.error('security', `Failed to parse URL: ${url}`, e)
  }
}

function createWindow(): void {
  const devIconPath = join(process.cwd(), 'build', 'icon.ico')
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 900,
    minHeight: 600,
    show: false,
    autoHideMenuBar: true,
    frame: false,
    titleBarStyle: 'hidden',
    backgroundColor: '#0b0b10',
    icon: existsSync(devIconPath) ? devIconPath : undefined,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: true
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow?.show()
  })

  setTimeout(() => {
    if (mainWindow && !mainWindow.isVisible()) mainWindow.show()
  }, 4000)

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    validateAndOpenExternal(url)
    return { action: 'deny' }
  })

  if (process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
    mainWindow.webContents.openDevTools({ mode: 'detach' })
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
    if (process.env['DEBUG_PROD'] === '1' || process.argv.includes('--devtools')) {
      mainWindow.webContents.openDevTools({ mode: 'detach' })
    }
  }

  mainWindow.webContents.on('render-process-gone', (_event, details) => {
    log.error('main', 'renderer crashed', details)
  })
  mainWindow.webContents.on('did-fail-load', (_event, errorCode, errorDescription, url) => {
    log.error('main', 'did-fail-load', errorCode, errorDescription, url)
  })
  mainWindow.webContents.on('preload-error', (_event, preloadPath, error) => {
    log.error('main', 'preload-error', preloadPath, error)
  })
  if (isDevBuild) {
    mainWindow.webContents.on('console-message', (_event, level, message, line, sourceId) => {
      const prefix = ['LOG', 'WARN', 'ERROR', 'DEBUG'][level] ?? 'INFO'
      log.debug('renderer', `[${prefix}] ${message} (${sourceId}:${line})`)
    })
  }

  mainWindow.on('maximize', () => mainWindow?.webContents.send('window:maximized', true))
  mainWindow.on('unmaximize', () => mainWindow?.webContents.send('window:maximized', false))
}

app.whenReady().then(async () => {
  app.setAppUserModelId('com.himan.notepadpluss')
  const settings = await getSettings()
  await ensureLibraryRoot(settings.libraryPath)

  const allowedPermissions = new Set([
    'local-fonts',
    'clipboard-read',
    'clipboard-sanitized-write'
  ])
  session.defaultSession.setPermissionRequestHandler((_wc, permission, callback) => {
    callback(allowedPermissions.has(permission))
  })
  session.defaultSession.setPermissionCheckHandler((_wc, permission) =>
    allowedPermissions.has(permission)
  )

  registerAssetProtocolHandler()
  registerLibraryHandlers()
  registerFileHandlers()
  registerClipboardHandlers()
  registerSettingsHandlers()
  registerMediaHandlers()
  registerImageHandlers()
  registerPdfHandlers()

  ipcMain.handle(CHANNELS.app.openExternal, async (_event, url: string) => {
    await validateAndOpenExternal(url)
  })
  ipcMain.handle(CHANNELS.app.minimize, () => {
    mainWindow?.minimize()
  })
  ipcMain.handle(CHANNELS.app.maximizeToggle, () => {
    if (!mainWindow) return
    if (mainWindow.isMaximized()) mainWindow.unmaximize()
    else mainWindow.maximize()
  })
  ipcMain.handle(CHANNELS.app.close, () => {
    mainWindow?.close()
  })
  ipcMain.handle(CHANNELS.app.isMaximized, () => {
    return mainWindow?.isMaximized() ?? false
  })

  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  shutdownMediaController()
  if (process.platform !== 'darwin') app.quit()
})

app.on('before-quit', () => {
  shutdownMediaController()
})

process.on('uncaughtException', (err) => {
  log.error('main', 'uncaughtException', err)
})

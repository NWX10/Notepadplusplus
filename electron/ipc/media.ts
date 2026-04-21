import { ipcMain } from 'electron'
import { CHANNELS } from '../../src/shared/channels'
import { getMediaController } from '../services/mediaController'
import type { MediaCommand, MediaStatus } from '../../src/shared/types'

const COMMAND_MAP: Record<MediaCommand, string> = {
  playPause: 'playpause',
  play: 'play',
  pause: 'pause',
  next: 'next',
  previous: 'previous',
  stop: 'stop',
  volumeUp: 'volup',
  volumeDown: 'voldown',
  mute: 'mute'
}

export function registerMediaHandlers(): void {
  const controller = getMediaController()

  ipcMain.handle(
    CHANNELS.media.command,
    async (_event, action: MediaCommand): Promise<{ ok: boolean; error?: string }> => {
      if (!controller.isSupported()) {
        return { ok: false, error: 'Media controls are only supported on Windows' }
      }
      const psCmd = COMMAND_MAP[action]
      if (!psCmd) return { ok: false, error: `unknown media action: ${action}` }
      return controller.sendCommand(psCmd)
    }
  )

  ipcMain.handle(CHANNELS.media.getStatus, async (): Promise<MediaStatus> => {
    if (!controller.isSupported()) {
      return { hasSession: false, supported: false }
    }
    return controller.getStatus()
  })
}

export function shutdownMediaController(): void {
  getMediaController().stop()
}

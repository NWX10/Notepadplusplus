import { spawn, type ChildProcess } from 'node:child_process'
import { log } from '../main/logger'

/**
 * Persistent PowerShell helper that:
 *  - Sends Windows media keys (play/pause, next, prev, volume, mute) via Win32 keybd_event.
 *  - Reads "Now Playing" from Windows.Media.Control SMTC for the current session.
 *
 * Uses a single line-based protocol: write a command on stdin, read response lines
 * until the literal `__END__` sentinel. The helper itself emits a `READY` line
 * followed by the sentinel as soon as it finishes booting.
 *
 * NOTE: PowerShell uses backtick (`) as its escape character, and we need it in the
 * generic-arity type name "IAsyncOperation`1". Embedding a literal backtick inside
 * a JS String.raw template is awkward, so we use the `__BT__` placeholder and
 * substitute it with `String.fromCharCode(96)` after the fact.
 */

const PS_HELPER_TEMPLATE = String.raw`
$ErrorActionPreference = 'Continue'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$signature = @'
[DllImport("user32.dll", SetLastError=true)]
public static extern void keybd_event(byte bVk, byte bScan, uint dwFlags, uint dwExtraInfo);

[DllImport("user32.dll", SetLastError=true)]
public static extern uint MapVirtualKey(uint uCode, uint uMapType);
'@
$Win32 = Add-Type -MemberDefinition $signature -Name MediaKeysHelper -Namespace NppHelper -PassThru
# Flag combinations for keybd_event:
#   KEYEVENTF_EXTENDEDKEY = 0x0001
#   KEYEVENTF_KEYUP       = 0x0002
#   KEYEVENTF_SCANCODE    = 0x0008
$EXT_DOWN = 0x0001
$EXT_UP   = 0x0003
$VK = @{
    next      = 0xB0
    prev      = 0xB1
    stop      = 0xB2
    playpause = 0xB3
    mute      = 0xAD
    voldown   = 0xAE
    volup     = 0xAF
}

function Send-MediaKey($vk) {
    # Use KEYEVENTF_EXTENDEDKEY for media/volume keys so Windows treats them as
    # the dedicated "extended" virtual keys instead of regular character input.
    $scan = [byte]($Win32::MapVirtualKey([uint32]$vk, [uint32]0) -band 0xFF)
    $Win32::keybd_event([byte]$vk, $scan, $EXT_DOWN, 0) | Out-Null
    Start-Sleep -Milliseconds 30
    $Win32::keybd_event([byte]$vk, $scan, $EXT_UP, 0) | Out-Null
}

$script:winrtReady = $false
$script:asTaskGeneric = $null
$script:mgr = $null

function Init-WinRT {
    if ($script:winrtReady) { return }
    $null = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager,Windows.Media.Control,ContentType=WindowsRuntime]
    $null = Add-Type -AssemblyName System.Runtime.WindowsRuntime
    $methods = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
        $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation__BT__1'
    }
    if (-not $methods -or $methods.Count -eq 0) { throw 'AsTask<T> not found' }
    $script:asTaskGeneric = $methods[0]
    $script:winrtReady = $true
}

function Await-Async($asyncOp, $resultType) {
    $task = $script:asTaskGeneric.MakeGenericMethod($resultType).Invoke($null, @($asyncOp))
    $task.Wait(-1) | Out-Null
    return $task.Result
}

function Get-Status {
    try {
        Init-WinRT
        if ($null -eq $script:mgr) {
            $script:mgr = Await-Async ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]::RequestAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager])
        }
        $session = $script:mgr.GetCurrentSession()
        if (-not $session) {
            return (@{ hasSession = $false } | ConvertTo-Json -Compress)
        }
        $props = Await-Async ($session.TryGetMediaPropertiesAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties])
        $playback = $session.GetPlaybackInfo()
        $timeline = $session.GetTimelineProperties()
        $payload = @{
            hasSession = $true
            title = [string]$props.Title
            artist = [string]$props.Artist
            album = [string]$props.AlbumTitle
            appId = [string]$session.SourceAppUserModelId
            status = $playback.PlaybackStatus.ToString()
            position = [double]$timeline.Position.TotalSeconds
            duration = [double]$timeline.EndTime.TotalSeconds
        }
        return ($payload | ConvertTo-Json -Compress)
    } catch {
        return (@{ hasSession = $false; error = $_.Exception.Message } | ConvertTo-Json -Compress)
    }
}

Write-Host 'READY'
Write-Host '__END__'

while ($true) {
    $line = [Console]::In.ReadLine()
    if ($null -eq $line) { break }
    $cmd = $line.Trim().ToLower()
    switch ($cmd) {
        'playpause' { Send-MediaKey $VK.playpause; Write-Host 'OK' }
        'play'      { Send-MediaKey $VK.playpause; Write-Host 'OK' }
        'pause'     { Send-MediaKey $VK.playpause; Write-Host 'OK' }
        'next'      { Send-MediaKey $VK.next;      Write-Host 'OK' }
        'previous'  { Send-MediaKey $VK.prev;      Write-Host 'OK' }
        'stop'      { Send-MediaKey $VK.stop;      Write-Host 'OK' }
        'volup'     { Send-MediaKey $VK.volup;     Write-Host 'OK' }
        'voldown'   { Send-MediaKey $VK.voldown;   Write-Host 'OK' }
        'mute'      { Send-MediaKey $VK.mute;      Write-Host 'OK' }
        'status'    { Get-Status }
        'quit'      { Write-Host 'OK'; Write-Host '__END__'; break }
        default     { Write-Host ('ERR ' + $cmd) }
    }
    Write-Host '__END__'
}
`

const PS_HELPER = PS_HELPER_TEMPLATE.replace(/__BT__/g, String.fromCharCode(96))

export interface MediaStatusResult {
  hasSession: boolean
  title?: string
  artist?: string
  album?: string
  appId?: string
  status?: string
  position?: number
  duration?: number
  error?: string
  supported: boolean
}

const SENTINEL = '__END__'

type PendingCallback = (lines: string[]) => void

class MediaController {
  private proc: ChildProcess | null = null
  private buffer = ''
  private queue: PendingCallback[] = []
  private readyPromise: Promise<boolean> | null = null
  private startedAt = 0
  private failed = false

  isSupported(): boolean {
    return process.platform === 'win32' && !this.failed
  }

  start(): Promise<boolean> {
    if (!this.isSupported()) return Promise.resolve(false)
    if (this.readyPromise) return this.readyPromise

    this.readyPromise = new Promise<boolean>((resolve) => {
      let resolved = false
      const settle = (ok: boolean): void => {
        if (resolved) return
        resolved = true
        resolve(ok)
      }

      try {
        const ps = spawn(
          'powershell.exe',
          [
            '-NoProfile',
            '-NoLogo',
            '-NonInteractive',
            '-ExecutionPolicy',
            'Bypass',
            '-Command',
            PS_HELPER
          ],
          { windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] }
        )

        const bootTimeout = setTimeout(() => {
          if (!resolved) {
            log.error('mediaController', 'powershell boot timed out')
            try {
              ps.kill()
            } catch {
              /* ignore */
            }
            this.failed = true
            settle(false)
          }
        }, 8000)

        ps.stdout?.setEncoding('utf8')
        ps.stdout?.on('data', (chunk: string) => this.onData(chunk))
        ps.stderr?.setEncoding('utf8')
        ps.stderr?.on('data', (e: string) => {
          const trimmed = e.trim()
          if (trimmed) log.error('mediaController:ps', trimmed)
        })
        ps.on('exit', (code) => {
          clearTimeout(bootTimeout)
          if (code !== 0 && code !== null) {
            log.error('mediaController', 'powershell exited with code', code)
          }
          this.proc = null
          this.readyPromise = null
          this.buffer = ''
          const drained = this.queue.splice(0, this.queue.length)
          drained.forEach((cb) => cb([]))
          if (!resolved) {
            this.failed = true
            settle(false)
          }
        })
        ps.on('error', (e) => {
          log.error('mediaController', 'spawn error', e)
          clearTimeout(bootTimeout)
          this.failed = true
          this.proc = null
          this.readyPromise = null
          settle(false)
        })

        this.proc = ps
        this.startedAt = Date.now()
        this.queue.push((lines) => {
          clearTimeout(bootTimeout)
          settle(lines[0] === 'READY')
        })
      } catch (e) {
        log.error('mediaController', 'start failed', e)
        this.failed = true
        settle(false)
      }
    })

    return this.readyPromise
  }

  private onData(chunk: string): void {
    this.buffer += chunk
    while (true) {
      const idx = this.buffer.indexOf(SENTINEL)
      if (idx === -1) break
      const segment = this.buffer.slice(0, idx)
      this.buffer = this.buffer.slice(idx + SENTINEL.length).replace(/^\r?\n/, '')
      const lines = segment
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter((l) => l.length > 0)
      const pending = this.queue.shift()
      if (pending) pending(lines)
    }
  }

  private async send(cmd: string, timeoutMs = 4000): Promise<string[]> {
    const ok = await this.start()
    if (!ok || !this.proc?.stdin) return []
    return new Promise<string[]>((resolve) => {
      let settled = false
      const cb: PendingCallback = (lines) => {
        if (settled) return
        settled = true
        clearTimeout(timer)
        resolve(lines)
      }
      const timer = setTimeout(() => {
        if (settled) return
        settled = true
        const i = this.queue.indexOf(cb)
        if (i >= 0) this.queue.splice(i, 1)
        resolve([])
      }, timeoutMs)
      this.queue.push(cb)
      try {
        this.proc!.stdin!.write(cmd + '\n')
      } catch {
        if (!settled) {
          settled = true
          clearTimeout(timer)
          const i = this.queue.indexOf(cb)
          if (i >= 0) this.queue.splice(i, 1)
          resolve([])
        }
      }
    })
  }

  async sendCommand(action: string): Promise<{ ok: boolean; error?: string }> {
    if (!this.isSupported()) {
      return { ok: false, error: 'Media controls require Windows' }
    }
    const lines = await this.send(action, 2500)
    if (lines.length === 0) return { ok: false, error: 'no response' }
    if (lines[0] === 'OK') return { ok: true }
    if (lines[0]?.startsWith('ERR')) return { ok: false, error: lines[0].slice(4).trim() }
    return { ok: false, error: 'unexpected response: ' + lines[0] }
  }

  async getStatus(): Promise<MediaStatusResult> {
    if (!this.isSupported()) {
      return { hasSession: false, supported: false }
    }
    const lines = await this.send('status', 6000)
    if (lines.length === 0) {
      return { hasSession: false, supported: true, error: 'no response' }
    }
    try {
      const parsed = JSON.parse(lines[0]) as Omit<MediaStatusResult, 'supported'>
      return { ...parsed, supported: true }
    } catch (e) {
      return {
        hasSession: false,
        supported: true,
        error: 'parse error: ' + (e as Error).message
      }
    }
  }

  stop(): void {
    if (!this.proc) return
    const proc = this.proc
    try {
      proc.stdin?.write('quit\n')
    } catch {
      /* ignore */
    }
    setTimeout(() => {
      try {
        proc.kill()
      } catch {
        /* ignore */
      }
    }, 200)
    this.proc = null
    this.readyPromise = null
    this.buffer = ''
  }

  uptimeMs(): number {
    return this.startedAt ? Date.now() - this.startedAt : 0
  }
}

let instance: MediaController | null = null
export function getMediaController(): MediaController {
  if (!instance) instance = new MediaController()
  return instance
}

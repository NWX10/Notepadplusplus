import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as Popover from '@radix-ui/react-popover'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  Volume1,
  Music2,
  Square,
  RotateCw
} from 'lucide-react'
import { ipc } from '@/lib/ipc'
import { cn } from '@/lib/cn'
import { log } from '@/lib/logger'
import { toast } from '@/store/toasts'
import type { MediaCommand, MediaStatus } from '@shared/types'

const POLL_MS = 4000
const POLL_MS_OPEN = 1500
const REFRESH_AFTER_CMD_MS = 350
const TICK_MS = 250

interface PolledStatus {
  status: MediaStatus | null
  polledAt: number
}

export function MediaControls(): JSX.Element | null {
  const [polled, setPolled] = useState<PolledStatus>({ status: null, polledAt: 0 })
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [now, setNow] = useState(Date.now())
  const mounted = useRef(true)

  const refresh = useCallback(async (): Promise<void> => {
    try {
      const next = await ipc.media.getStatus()
      if (mounted.current) setPolled({ status: next, polledAt: Date.now() })
    } catch (e) {
      log.warn('media', 'status error', e)
    }
  }, [])

  useEffect(() => {
    mounted.current = true
    void refresh()
    return () => {
      mounted.current = false
    }
  }, [refresh])

  useEffect(() => {
    const interval = open ? POLL_MS_OPEN : POLL_MS
    const id = window.setInterval(() => void refresh(), interval)
    return () => window.clearInterval(id)
  }, [refresh, open])

  useEffect(() => {
    if (!open && polled.status?.status !== 'Playing') return
    const id = window.setInterval(() => setNow(Date.now()), TICK_MS)
    return () => window.clearInterval(id)
  }, [open, polled.status?.status])

  const status = polled.status
  const interpolatedPosition = useMemo(() => {
    if (!status?.hasSession || typeof status.position !== 'number') return undefined
    if (status.status !== 'Playing') return status.position
    const elapsed = (now - polled.polledAt) / 1000
    const next = status.position + elapsed
    if (typeof status.duration === 'number' && status.duration > 0) {
      return Math.min(next, status.duration)
    }
    return next
  }, [status, polled.polledAt, now])

  const send = useCallback(
    async (action: MediaCommand): Promise<void> => {
      if (busy) return
      setBusy(true)
      try {
        const result = await ipc.media.command(action)
        if (!result.ok) {
          toast.warn('Media control', result.error ?? 'Unknown error')
        } else if (action === 'volumeUp' || action === 'volumeDown' || action === 'mute') {
          // System volume changes have no in-app feedback; show a hint.
          toast.info(
            action === 'mute'
              ? 'Toggled mute'
              : action === 'volumeUp'
                ? 'Volume up'
                : 'Volume down',
            undefined,
            900
          )
        }
      } catch (e) {
        toast.error('Media control failed', String(e))
      } finally {
        setBusy(false)
        window.setTimeout(() => void refresh(), REFRESH_AFTER_CMD_MS)
      }
    },
    [busy, refresh]
  )

  if (status && status.supported === false) return null

  const isPlaying = status?.status === 'Playing'
  const hasSession = !!status?.hasSession
  const display = formatDisplay(status)

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <div
        className={cn(
          'titlebar-no-drag flex items-center gap-1.5 px-2 py-0.5 rounded-md',
          'bg-surface/40 border border-border/50 hover:border-border-strong/70',
          'transition-colors',
          !hasSession && 'opacity-70'
        )}
      >
        <MediaButton
          label="Previous"
          onClick={() => void send('previous')}
          disabled={!hasSession}
        >
          <SkipBack size={12} />
        </MediaButton>
        <MediaButton
          label={isPlaying ? 'Pause' : 'Play'}
          highlight={isPlaying}
          onClick={() => void send('playPause')}
          disabled={!hasSession}
        >
          {isPlaying ? <Pause size={13} /> : <Play size={13} />}
        </MediaButton>
        <MediaButton
          label="Next"
          onClick={() => void send('next')}
          disabled={!hasSession}
        >
          <SkipForward size={12} />
        </MediaButton>

        <Popover.Trigger asChild>
          <button
            className={cn(
              'flex items-center gap-1.5 max-w-[200px] min-w-0 px-1.5 py-0.5 rounded',
              'text-[11px] text-text-dim hover:text-text hover:bg-surface-2',
              'transition-colors'
            )}
            aria-label="Now playing details"
          >
            <Music2 size={11} className="flex-shrink-0 text-accent" />
            <span className="truncate">{display}</span>
          </button>
        </Popover.Trigger>
      </div>

      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={8}
          className="glass z-[60] w-[320px] rounded-xl p-3 shadow-soft border border-border/60"
          onOpenAutoFocus={(e) => e.preventDefault()}
        >
          <NowPlayingPanel
            status={status}
            interpolatedPosition={interpolatedPosition}
            onCommand={(c) => void send(c)}
            onRefresh={() => void refresh()}
          />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}

interface MediaButtonProps {
  label: string
  onClick(): void
  disabled?: boolean
  highlight?: boolean
  children: React.ReactNode
}

const MediaButton = memo(function MediaButton({
  label,
  onClick,
  disabled,
  highlight,
  children
}: MediaButtonProps): JSX.Element {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={cn(
        'flex h-6 w-6 items-center justify-center rounded transition-colors',
        'text-text-dim hover:text-text hover:bg-surface-2',
        highlight && 'text-accent',
        disabled && 'opacity-40 cursor-not-allowed hover:bg-transparent hover:text-text-dim'
      )}
    >
      {children}
    </button>
  )
})

interface NowPlayingPanelProps {
  status: MediaStatus | null
  interpolatedPosition?: number
  onCommand(action: MediaCommand): void
  onRefresh(): void
}

function NowPlayingPanel({
  status,
  interpolatedPosition,
  onCommand,
  onRefresh
}: NowPlayingPanelProps): JSX.Element {
  const isPlaying = status?.status === 'Playing'
  const has = !!status?.hasSession

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-start gap-3">
        <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-lg bg-surface-2 text-accent">
          <Music2 size={20} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-text-mute">
            <span
              className={cn(
                'inline-block h-1.5 w-1.5 rounded-full',
                has && isPlaying ? 'bg-ok animate-pulse' : has ? 'bg-warn' : 'bg-text-mute'
              )}
            />
            {has ? (isPlaying ? 'Now Playing' : status?.status ?? 'Paused') : 'No media'}
          </div>
          <AnimatePresence mode="wait">
            <motion.div
              key={status?.title ?? 'empty'}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
              className="mt-0.5 min-w-0"
            >
              <div className="truncate text-sm font-medium text-text">
                {status?.title || 'Nothing is playing'}
              </div>
              <div className="truncate text-[11px] text-text-dim">
                {status?.artist || (has ? 'Unknown artist' : 'Start playing audio anywhere')}
              </div>
              {status?.album ? (
                <div className="truncate text-[10px] text-text-mute">{status.album}</div>
              ) : null}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      <ProgressBar
        position={interpolatedPosition ?? status?.position}
        duration={status?.duration}
        playing={isPlaying}
      />

      <div className="flex items-center justify-between gap-1.5">
        <PanelButton label="Previous" onClick={() => onCommand('previous')} disabled={!has}>
          <SkipBack size={14} />
        </PanelButton>
        <PanelButton
          label={isPlaying ? 'Pause' : 'Play'}
          onClick={() => onCommand('playPause')}
          disabled={!has}
          primary
        >
          {isPlaying ? <Pause size={16} /> : <Play size={16} />}
        </PanelButton>
        <PanelButton label="Next" onClick={() => onCommand('next')} disabled={!has}>
          <SkipForward size={14} />
        </PanelButton>
        <div className="mx-0.5 h-5 w-px bg-border" />
        <PanelButton label="Stop" onClick={() => onCommand('stop')} disabled={!has}>
          <Square size={11} />
        </PanelButton>
      </div>

      <div className="flex items-center gap-1.5 rounded-md border border-border/60 bg-surface-2/40 p-1.5">
        <PanelButton label="Volume down" onClick={() => onCommand('volumeDown')} compact>
          <Volume1 size={13} />
        </PanelButton>
        <PanelButton label="Mute" onClick={() => onCommand('mute')} compact>
          <VolumeX size={13} />
        </PanelButton>
        <PanelButton label="Volume up" onClick={() => onCommand('volumeUp')} compact>
          <Volume2 size={13} />
        </PanelButton>
        <span className="ml-auto text-[10px] uppercase tracking-wide text-text-mute">
          System volume
        </span>
      </div>

      <div className="flex items-center justify-between text-[10px] text-text-mute">
        <span className="truncate">
          {status?.appId ? formatAppId(status.appId) : 'Listening to system audio'}
        </span>
        <button
          onClick={onRefresh}
          className="flex items-center gap-1 text-text-dim hover:text-text transition-colors"
          aria-label="Refresh"
        >
          <RotateCw size={10} />
          Refresh
        </button>
      </div>

      {status?.error ? (
        <div className="rounded border border-warn/40 bg-warn/10 px-2 py-1 text-[10px] text-warn">
          {status.error}
        </div>
      ) : null}
    </div>
  )
}

interface PanelButtonProps {
  label: string
  onClick(): void
  disabled?: boolean
  primary?: boolean
  compact?: boolean
  children: React.ReactNode
}

function PanelButton({
  label,
  onClick,
  disabled,
  primary,
  compact,
  children
}: PanelButtonProps): JSX.Element {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      className={cn(
        'flex items-center justify-center rounded-md transition-colors',
        primary
          ? 'h-8 w-8 bg-accent/15 text-accent hover:bg-accent/25'
          : compact
            ? 'h-6 w-6 text-text-dim hover:text-text hover:bg-surface-3'
            : 'h-7 w-7 text-text-dim hover:text-text hover:bg-surface-2',
        disabled && 'opacity-40 cursor-not-allowed hover:bg-transparent'
      )}
    >
      {children}
    </button>
  )
}

interface ProgressBarProps {
  position?: number
  duration?: number
  playing?: boolean
}

function ProgressBar({ position, duration, playing }: ProgressBarProps): JSX.Element {
  const hasTimeline =
    typeof position === 'number' && typeof duration === 'number' && duration > 0
  const pct = hasTimeline ? Math.max(0, Math.min(1, (position ?? 0) / (duration ?? 1))) * 100 : 0
  return (
    <div className="flex flex-col gap-1">
      <div className="h-1 w-full overflow-hidden rounded-full bg-surface-2">
        <motion.div
          className={cn('h-full', playing ? 'bg-accent' : 'bg-text-dim/60')}
          initial={false}
          animate={{ width: `${pct}%` }}
          transition={{ duration: playing ? 0.25 : 0.4, ease: 'linear' }}
        />
      </div>
      <div className="flex justify-between text-[10px] text-text-mute tabular-nums">
        <span>{hasTimeline ? formatTime(position ?? 0) : '--:--'}</span>
        <span>{hasTimeline ? formatTime(duration ?? 0) : '--:--'}</span>
      </div>
    </div>
  )
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '--:--'
  const total = Math.floor(seconds)
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}

function formatDisplay(status: MediaStatus | null): string {
  if (!status || !status.hasSession) return 'No media'
  const title = status.title?.trim()
  const artist = status.artist?.trim()
  if (title && artist) return `${title} — ${artist}`
  if (title) return title
  if (artist) return artist
  if (status.appId) return formatAppId(status.appId)
  return 'Now playing'
}

function formatAppId(appId: string): string {
  if (!appId) return ''
  if (/spotify/i.test(appId)) return 'Spotify'
  if (/chrome/i.test(appId)) return 'Chrome'
  if (/edge|msedge/i.test(appId)) return 'Edge'
  if (/firefox/i.test(appId)) return 'Firefox'
  if (/comet/i.test(appId)) return 'Comet'
  if (/brave/i.test(appId)) return 'Brave'
  if (/opera/i.test(appId)) return 'Opera'
  if (/foobar/i.test(appId)) return 'foobar2000'
  if (/vlc/i.test(appId)) return 'VLC'
  if (/itunes|apple\.?music/i.test(appId)) return 'Apple Music'
  if (/zen[_-]?media|zenplayer/i.test(appId)) return 'Zen'
  if (/youtube\.?music/i.test(appId)) return 'YouTube Music'

  const segments = appId.split(/[!\\.]/).filter(Boolean)
  const friendly = segments.find((s) => /^[A-Za-z][A-Za-z0-9_-]*$/.test(s) && /[a-z]/.test(s))
  if (friendly) return friendly
  const first = segments[0]
  if (first && first.length <= 16) return first
  return appId.length > 20 ? appId.slice(0, 18) + '…' : appId
}

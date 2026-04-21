const READING_WPM = 220

export function readingTimeMinutes(words: number): number {
  if (words <= 0) return 0
  return Math.ceil(words / READING_WPM)
}

export function formatReadingTime(words: number): string {
  if (words <= 0) return '—'
  const seconds = Math.round((words / READING_WPM) * 60)
  if (seconds < 60) {
    if (seconds <= 5) return '<5s read'
    return `${seconds}s read`
  }
  const mins = readingTimeMinutes(words)
  if (mins === 1) return '1 min read'
  if (mins < 60) return `${mins} min read`
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return m === 0 ? `${h}h read` : `${h}h ${m}m read`
}

export function formatNumber(n: number): string {
  return n.toLocaleString()
}

export function clampPct(value: number): number {
  return Math.max(0, Math.min(100, value))
}

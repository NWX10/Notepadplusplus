export function applyAccent(accent: string, target: HTMLElement = document.documentElement): void {
  const trimmed = (accent || '').trim() || '#a78bfa'
  target.style.setProperty('--accent', trimmed)
  const rgb = hexToRgbChannels(trimmed)
  if (rgb) target.style.setProperty('--accent-rgb', rgb)
  const glow = hexToRgba(trimmed, 0.35)
  if (glow) target.style.setProperty('--accent-glow', glow)
  const glowSoft = hexToRgba(trimmed, 0.18)
  if (glowSoft) target.style.setProperty('--accent-glow-soft', glowSoft)
  const soft = hexToRgba(trimmed, 0.12)
  if (soft) target.style.setProperty('--accent-soft', soft)
  const mute = hexToRgba(trimmed, 0.04)
  if (mute) target.style.setProperty('--accent-mute', mute)
  const accent2 = darkenColor(trimmed, 0.15)
  if (accent2) {
    target.style.setProperty('--accent-2', accent2)
    const rgb2 = hexToRgbChannels(accent2)
    if (rgb2) target.style.setProperty('--accent-2-rgb', rgb2)
  }
}

export function hexToRgbChannels(hex: string): string | null {
  const m = /^#?([a-f\d]{6})$/i.exec(hex.trim())
  if (!m) return null
  const int = parseInt(m[1], 16)
  const r = (int >> 16) & 0xff
  const g = (int >> 8) & 0xff
  const b = int & 0xff
  return `${r} ${g} ${b}`
}

export function hexToRgba(hex: string, alpha: number): string | null {
  const m = /^#?([a-f\d]{6})$/i.exec(hex.trim())
  if (!m) return null
  const int = parseInt(m[1], 16)
  const r = (int >> 16) & 0xff
  const g = (int >> 8) & 0xff
  const b = int & 0xff
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

export function darkenColor(hex: string, amount: number): string | null {
  const m = /^#?([a-f\d]{6})$/i.exec(hex.trim())
  if (!m) return null
  const int = parseInt(m[1], 16)
  const r = Math.max(0, Math.round(((int >> 16) & 0xff) * (1 - amount)))
  const g = Math.max(0, Math.round(((int >> 8) & 0xff) * (1 - amount)))
  const b = Math.max(0, Math.round((int & 0xff) * (1 - amount)))
  return `#${[r, g, b].map((x) => x.toString(16).padStart(2, '0')).join('')}`
}

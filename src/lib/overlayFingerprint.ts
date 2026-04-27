import type { OverlayDoc } from '@shared/types'

/**
 * Stable fingerprint of overlay stroke data so we can detect real changes
 * when `initial` is a new object instance (or when stroke count matches but content differs).
 */
export function strokesFingerprint(overlay: OverlayDoc | null | undefined): string {
  return JSON.stringify(overlay?.strokes ?? [])
}

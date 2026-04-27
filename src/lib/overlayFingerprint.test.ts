import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import type { OverlayDoc } from '@shared/types'
import { strokesFingerprint } from './overlayFingerprint.ts'

describe('strokesFingerprint', () => {
  it('differs when stroke count is equal but coordinates differ', () => {
    const base = {
      width: 100,
      height: 50,
      strokes: [
        {
          points: [
            [1, 2, 0.5],
            [3, 4, 0.5]
          ],
          color: '#fff',
          size: 3
        }
      ]
    } satisfies OverlayDoc

    const moved: OverlayDoc = {
      ...base,
      strokes: [
        {
          ...base.strokes[0],
          points: [
            [10, 20, 0.5],
            [30, 40, 0.5]
          ]
        }
      ]
    }

    assert.notEqual(strokesFingerprint(base), strokesFingerprint(moved))
  })

  it('is stable for equivalent overlay instances', () => {
    const a: OverlayDoc = {
      width: 1,
      height: 1,
      strokes: [{ points: [[0, 0, 0.5]], color: '#000', size: 2 }]
    }
    const b: OverlayDoc = structuredClone(a)
    assert.strictEqual(strokesFingerprint(a), strokesFingerprint(b))
  })

  it('normalizes null and missing overlay to empty strokes', () => {
    assert.strictEqual(strokesFingerprint(null), strokesFingerprint(undefined))
    assert.strictEqual(strokesFingerprint(null), '[]')
  })
})

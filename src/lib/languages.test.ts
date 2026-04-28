import { test, describe } from 'node:test'
import assert from 'node:assert'
import {
  chooseTranslateTargetForSource,
  getAutoDetectedBlockDirection,
  normalizeTranslateTarget
} from './languages.ts'

describe('language behavior helpers', () => {
  describe('getAutoDetectedBlockDirection', () => {
    test('does not change direction when auto RTL detection is disabled', () => {
      assert.strictEqual(
        getAutoDetectedBlockDirection({
          text: 'مرحبا بالعالم',
          currentDir: null,
          enabled: false
        }),
        null
      )
    })

    test('sets Arabic text to RTL when detection is enabled', () => {
      assert.strictEqual(
        getAutoDetectedBlockDirection({
          text: 'مرحبا بالعالم',
          currentDir: null,
          enabled: true
        }),
        'rtl'
      )
    })

    test('clears automatic RTL when the current block becomes English', () => {
      assert.strictEqual(
        getAutoDetectedBlockDirection({
          text: 'Back to English',
          currentDir: 'rtl',
          enabled: true
        }),
        null
      )
    })

    test('preserves manually chosen LTR direction', () => {
      assert.strictEqual(
        getAutoDetectedBlockDirection({
          text: 'مرحبا بالعالم',
          currentDir: 'ltr',
          enabled: true
        }),
        'ltr'
      )
    })
  })

  describe('translation target helpers', () => {
    test('uses configured target languages except auto', () => {
      assert.strictEqual(normalizeTranslateTarget('ar'), 'ar')
      assert.strictEqual(normalizeTranslateTarget('auto'), 'en')
      assert.strictEqual(normalizeTranslateTarget('made-up'), 'en')
    })

    test('avoids Arabic-to-Arabic when source is detected as Arabic', () => {
      assert.strictEqual(chooseTranslateTargetForSource('مرحبا', 'ar'), 'en')
    })

    test('avoids English-to-English when source is detected as English', () => {
      assert.strictEqual(chooseTranslateTargetForSource('hello', 'en'), 'ar')
    })

    test('keeps a different configured target language', () => {
      assert.strictEqual(chooseTranslateTargetForSource('hello', 'fr'), 'fr')
    })

    test('keeps the configured target when there is no source text yet', () => {
      assert.strictEqual(chooseTranslateTargetForSource('', 'en'), 'en')
    })
  })
})

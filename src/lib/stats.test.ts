import { test, describe } from 'node:test'
import assert from 'node:assert'
import { readingTimeMinutes, formatReadingTime, formatNumber, clampPct } from './stats.ts'

describe('stats.ts lib', () => {
  describe('readingTimeMinutes', () => {
    test('returns 0 for 0 words', () => {
      assert.strictEqual(readingTimeMinutes(0), 0)
    })

    test('returns 0 for negative words', () => {
      assert.strictEqual(readingTimeMinutes(-10), 0)
    })

    test('returns 1 for 1 word', () => {
      assert.strictEqual(readingTimeMinutes(1), 1)
    })

    test('returns 1 for words exactly equal to READING_WPM (220)', () => {
      assert.strictEqual(readingTimeMinutes(220), 1)
    })

    test('returns 2 for words slightly above READING_WPM', () => {
      assert.strictEqual(readingTimeMinutes(221), 2)
    })

    test('returns 60 for words equal to 60 * READING_WPM', () => {
      assert.strictEqual(readingTimeMinutes(220 * 60), 60)
    })
  })

  describe('formatReadingTime', () => {
    test('returns — for 0 or negative words', () => {
      assert.strictEqual(formatReadingTime(0), '—')
      assert.strictEqual(formatReadingTime(-5), '—')
    })

    test('returns <5s read for very few words', () => {
      // 1 word at 220 wpm is ~0.27s
      assert.strictEqual(formatReadingTime(1), '<5s read')
    })

    test('returns seconds read for sub-minute times > 5s', () => {
      // 30 words at 220 wpm = 30/220 * 60 = 8.18s
      assert.strictEqual(formatReadingTime(30), '8s read')
      // 180 words at 220 wpm = 180/220 * 60 = 49.09s
      assert.strictEqual(formatReadingTime(180), '49s read')
    })

    test('returns 1 min read for exactly 220 words', () => {
      assert.strictEqual(formatReadingTime(220), '1 min read')
    })

    test('returns N min read for multiple minutes', () => {
      // 660 words = 3 mins
      assert.strictEqual(formatReadingTime(660), '3 min read')
    })

    test('returns Nh read for exact hours', () => {
      // 13200 words = 60 mins = 1h
      assert.strictEqual(formatReadingTime(13200), '1h read')
    })

    test('returns Nh Mm read for hours and minutes', () => {
      // 13200 + 220 words = 61 mins = 1h 1m
      assert.strictEqual(formatReadingTime(13420), '1h 1m read')
    })

    test('handles boundary transitions correctly', () => {
      // <5s to 6s
      assert.strictEqual(formatReadingTime(20), '<5s read')
      assert.strictEqual(formatReadingTime(21), '6s read')

      // 59s to 1 min
      assert.strictEqual(formatReadingTime(218), '59s read')
      assert.strictEqual(formatReadingTime(219), '1 min read')

      // 1 min to 2 min
      assert.strictEqual(formatReadingTime(220), '1 min read')
      assert.strictEqual(formatReadingTime(221), '2 min read')

      // 59 min to 1h
      assert.strictEqual(formatReadingTime(12980), '59 min read')
      assert.strictEqual(formatReadingTime(12981), '1h read')

      // 1h to 1h 1m
      assert.strictEqual(formatReadingTime(13200), '1h read')
      assert.strictEqual(formatReadingTime(13201), '1h 1m read')
    })
  })

  describe('formatNumber', () => {
    test('formats numbers with locale separators', () => {
      // This test might be locale-dependent in some environments,
      // but usually defaults to comma or space in CI.
      const result = formatNumber(1234567)
      assert.ok(result.includes('1') && result.includes('234') && result.includes('567'))
    })
  })

  describe('clampPct', () => {
    test('clamps values between 0 and 100', () => {
      assert.strictEqual(clampPct(-10), 0)
      assert.strictEqual(clampPct(150), 100)
      assert.strictEqual(clampPct(50), 50)
      assert.strictEqual(clampPct(0), 0)
      assert.strictEqual(clampPct(100), 100)
    })
  })
})

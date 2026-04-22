import { test, describe } from 'node:test'
import assert from 'node:assert'
import { uid, clamp, formatBytes, capitalize } from './utils.ts'

describe('utils.ts lib', () => {
  describe('uid', () => {
    test('generates a string with default prefix', () => {
      const id = uid()
      assert.ok(id.startsWith('id_'))
      assert.ok(id.length > 3)
    })

    test('generates a string with custom prefix', () => {
      const id = uid('test')
      assert.ok(id.startsWith('test_'))
      assert.ok(id.length > 5)
    })

    test('generates an id with the expected structure', () => {
      const id = uid()
      const parts = id.split('_')

      assert.ok(id.startsWith('id_'))
      assert.strictEqual(parts[0], 'id')
      assert.ok(parts.length >= 2)
      assert.ok(parts.slice(1).join('_').length > 0)
    })
  })

  describe('clamp', () => {
    test('returns value if within range', () => {
      assert.strictEqual(clamp(5, 0, 10), 5)
    })

    test('returns min if value is less than min', () => {
      assert.strictEqual(clamp(-5, 0, 10), 0)
    })

    test('returns max if value is greater than max', () => {
      assert.strictEqual(clamp(15, 0, 10), 10)
    })

    test('handles negative ranges', () => {
      assert.strictEqual(clamp(-15, -20, -10), -15)
      assert.strictEqual(clamp(-25, -20, -10), -20)
      assert.strictEqual(clamp(-5, -20, -10), -10)
    })

    test('handles min and max equal', () => {
      assert.strictEqual(clamp(5, 10, 10), 10)
      assert.strictEqual(clamp(15, 10, 10), 10)
    })
  })

  describe('formatBytes', () => {
    test('formats bytes (< 1024)', () => {
      assert.strictEqual(formatBytes(0), '0 B')
      assert.strictEqual(formatBytes(500), '500 B')
      assert.strictEqual(formatBytes(1023), '1023 B')
    })

    test('handles negative bytes gracefully', () => {
      assert.strictEqual(formatBytes(-100), '-100 B')
    })

    test('formats kilobytes (>= 1024 and < 1024 * 1024)', () => {
      assert.strictEqual(formatBytes(1024), '1.0 KB')
      assert.strictEqual(formatBytes(1536), '1.5 KB')
      assert.strictEqual(formatBytes(1048575), '1024.0 KB')
    })

    test('formats megabytes (>= 1024 * 1024)', () => {
      assert.strictEqual(formatBytes(1024 * 1024), '1.0 MB')
      assert.strictEqual(formatBytes(1024 * 1024 * 2.5), '2.5 MB')
      assert.strictEqual(formatBytes(1024 * 1024 * 1024), '1024.0 MB')
    })
  })

  describe('capitalize', () => {
    test('capitalizes first letter of a lowercase string', () => {
      assert.strictEqual(capitalize('hello'), 'Hello')
    })

    test('keeps uppercase first letter intact', () => {
      assert.strictEqual(capitalize('Hello'), 'Hello')
    })

    test('does not change subsequent uppercase letters', () => {
      assert.strictEqual(capitalize('tEST'), 'TEST')
    })

    test('handles empty string', () => {
      assert.strictEqual(capitalize(''), '')
    })

    test('handles single character', () => {
      assert.strictEqual(capitalize('a'), 'A')
      assert.strictEqual(capitalize('A'), 'A')
    })
  })
})

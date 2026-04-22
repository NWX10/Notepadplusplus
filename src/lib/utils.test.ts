import { test, describe } from 'node:test'
import assert from 'node:assert'
import { uid, clamp, formatBytes, capitalize } from './utils.ts'

describe('utils.ts lib', () => {
  describe('uid', () => {
    test('generates a string with default prefix', () => {
      const id = uid()
      assert.ok(id.startsWith('id_'))
      assert.strictEqual(id.length > 3, true)
    })

    test('generates a string with custom prefix', () => {
      const id = uid('test')
      assert.ok(id.startsWith('test_'))
      assert.strictEqual(id.length > 5, true)
    })

    test('generates unique ids', () => {
      const id1 = uid()
      const id2 = uid()
      assert.notStrictEqual(id1, id2)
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
    test('returns B for < 1024 bytes', () => {
      assert.strictEqual(formatBytes(0), '0 B')
      assert.strictEqual(formatBytes(512), '512 B')
      assert.strictEqual(formatBytes(1023), '1023 B')
    })

    test('handles negative bytes gracefully', () => {
      assert.strictEqual(formatBytes(-100), '-100 B')
    })

    test('returns KB for >= 1024 bytes and < 1 MB', () => {
      assert.strictEqual(formatBytes(1024), '1.0 KB')
      assert.strictEqual(formatBytes(1536), '1.5 KB')
      assert.strictEqual(formatBytes(1024 * 1024 - 1), '1024.0 KB')
    })

    test('returns MB for >= 1 MB', () => {
      assert.strictEqual(formatBytes(1024 * 1024), '1.0 MB')
      assert.strictEqual(formatBytes(1024 * 1024 * 1.5), '1.5 MB')
      assert.strictEqual(formatBytes(1024 * 1024 * 1024), '1024.0 MB') // It only goes up to MB based on current implementation
    })
  })

  describe('capitalize', () => {
    test('capitalizes the first letter of a lowercase string', () => {
      assert.strictEqual(capitalize('hello'), 'Hello')
    })

    test('keeps the first letter capitalized if it already is', () => {
      assert.strictEqual(capitalize('World'), 'World')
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

import { test, describe } from 'node:test'
import assert from 'node:assert'
import { uid, clamp, formatBytes, capitalize } from './utils.ts'

describe('utils.ts lib', () => {
  describe('uid', () => {
    test('generates a string starting with default prefix "id_"', () => {
      const id = uid()
      assert.ok(id.startsWith('id_'))
    })

    test('generates a string starting with custom prefix', () => {
      const id = uid('test')
      assert.ok(id.startsWith('test_'))
    })

    test('generates unique strings', () => {
      const id1 = uid()
      const id2 = uid()
      assert.notStrictEqual(id1, id2)

      const ids = new Set()
      for (let i = 0; i < 1000; i++) {
        ids.add(uid())
      }
      assert.strictEqual(ids.size, 1000)
    })

    test('generates a string with length greater than prefix', () => {
      const id = uid()
      assert.ok(id.length > 3)

      const customId = uid('my_prefix')
      assert.ok(customId.length > 'my_prefix_'.length)
    })
  })

  describe('clamp', () => {
    test('returns value when within limits', () => {
      assert.strictEqual(clamp(5, 0, 10), 5)
    })

    test('returns min when value is below limits', () => {
      assert.strictEqual(clamp(-5, 0, 10), 0)
    })

    test('returns max when value is above limits', () => {
      assert.strictEqual(clamp(15, 0, 10), 10)
    })
  })

  describe('formatBytes', () => {
    test('formats bytes (< 1024)', () => {
      assert.strictEqual(formatBytes(0), '0 B')
      assert.strictEqual(formatBytes(500), '500 B')
      assert.strictEqual(formatBytes(1023), '1023 B')
    })

    test('formats kilobytes (>= 1024 and < 1024 * 1024)', () => {
      assert.strictEqual(formatBytes(1024), '1.0 KB')
      assert.strictEqual(formatBytes(1536), '1.5 KB')
      assert.strictEqual(formatBytes(1048575), '1024.0 KB')
    })

    test('formats megabytes (>= 1024 * 1024)', () => {
      assert.strictEqual(formatBytes(1024 * 1024), '1.0 MB')
      assert.strictEqual(formatBytes(1024 * 1024 * 2.5), '2.5 MB')
    })
  })

  describe('capitalize', () => {
    test('capitalizes first letter of a lowercase string', () => {
      assert.strictEqual(capitalize('hello'), 'Hello')
    })

    test('keeps uppercase first letter intact', () => {
      assert.strictEqual(capitalize('Hello'), 'Hello')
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

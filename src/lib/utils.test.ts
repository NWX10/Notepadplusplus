import { test, describe } from 'node:test'
import assert from 'node:assert'
import { clamp } from './utils.ts'

describe('utils.ts lib', () => {
  describe('clamp', () => {
    test('returns value if it is between min and max', () => {
      assert.strictEqual(clamp(5, 0, 10), 5)
      assert.strictEqual(clamp(1.5, 0, 10), 1.5)
      assert.strictEqual(clamp(-5, -10, 0), -5)
    })

    test('returns min if value is less than min', () => {
      assert.strictEqual(clamp(-1, 0, 10), 0)
      assert.strictEqual(clamp(0, 5, 10), 5)
      assert.strictEqual(clamp(-15, -10, 0), -10)
    })

    test('returns max if value is greater than max', () => {
      assert.strictEqual(clamp(15, 0, 10), 10)
      assert.strictEqual(clamp(100, 5, 10), 10)
      assert.strictEqual(clamp(5, -10, 0), 0)
    })

    test('returns value if value equals min', () => {
      assert.strictEqual(clamp(0, 0, 10), 0)
      assert.strictEqual(clamp(-10, -10, 0), -10)
    })

    test('returns value if value equals max', () => {
      assert.strictEqual(clamp(10, 0, 10), 10)
      assert.strictEqual(clamp(0, -10, 0), 0)
    })
  })
})

import { test, describe } from 'node:test'
import assert from 'node:assert'
import { base64ToBytes, bytesToBase64 } from './binary.ts'

describe('binary.ts lib', () => {
  describe('base64ToBytes', () => {
    test('converts simple ASCII string to bytes', () => {
      // 'Hello World' -> 'SGVsbG8gV29ybGQ='
      const base64 = 'SGVsbG8gV29ybGQ='
      const expected = new Uint8Array([72, 101, 108, 108, 111, 32, 87, 111, 114, 108, 100])
      assert.deepStrictEqual(base64ToBytes(base64), expected)
    })

    test('converts empty string to empty Uint8Array', () => {
      assert.deepStrictEqual(base64ToBytes(''), new Uint8Array(0))
    })

    test('converts binary data containing all possible byte values', () => {
      // Create expected bytes containing values 0-255
      const expected = new Uint8Array(256)
      for (let i = 0; i < 256; i++) {
        expected[i] = i
      }
      // Base64 representation of 0-255 bytes
      const base64 = 'AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8gISIjJCUmJygpKissLS4vMDEyMzQ1Njc4OTo7PD0+P0BBQkNERUZHSElKS0xNTk9QUVJTVFVWV1hZWltcXV5fYGFiY2RlZmdoaWprbG1ub3BxcnN0dXZ3eHl6e3x9fn+AgYKDhIWGh4iJiouMjY6PkJGSk5SVlpeYmZqbnJ2en6ChoqOkpaanqKmqq6ytrq+wsbKztLW2t7i5uru8vb6/wMHCw8TFxsfIycrLzM3Oz9DR0tPU1dbX2Nna29zd3t/g4eLj5OXm5+jp6uvs7e7v8PHy8/T19vf4+fr7/P3+/w=='
      assert.deepStrictEqual(base64ToBytes(base64), expected)
    })

    test('throws on invalid base64 input', () => {
      assert.throws(() => {
        base64ToBytes('invalid base64!!!')
      }, (err: Error) => {
        // In browsers, atob throws DOMException. In Node.js >= 20, it throws InvalidCharacterError or DOMException
        return err.name === 'DOMException' || err.name === 'InvalidCharacterError'
      })
    })
  })

  describe('bytesToBase64', () => {
    test('converts bytes to base64', () => {
      const bytes = new Uint8Array([72, 101, 108, 108, 111, 32, 87, 111, 114, 108, 100])
      assert.strictEqual(bytesToBase64(bytes), 'SGVsbG8gV29ybGQ=')
    })

    test('converts empty Uint8Array to empty string', () => {
      assert.strictEqual(bytesToBase64(new Uint8Array(0)), '')
    })

    test('converts binary data containing all possible byte values back to base64', () => {
      const bytes = new Uint8Array(256)
      for (let i = 0; i < 256; i++) {
        bytes[i] = i
      }
      const expected = 'AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8gISIjJCUmJygpKissLS4vMDEyMzQ1Njc4OTo7PD0+P0BBQkNERUZHSElKS0xNTk9QUVJTVFVWV1hZWltcXV5fYGFiY2RlZmdoaWprbG1ub3BxcnN0dXZ3eHl6e3x9fn+AgYKDhIWGh4iJiouMjY6PkJGSk5SVlpeYmZqbnJ2en6ChoqOkpaanqKmqq6ytrq+wsbKztLW2t7i5uru8vb6/wMHCw8TFxsfIycrLzM3Oz9DR0tPU1dbX2Nna29zd3t/g4eLj5OXm5+jp6uvs7e7v8PHy8/T19vf4+fr7/P3+/w=='
      assert.strictEqual(bytesToBase64(bytes), expected)
    })

    test('converts a large array correctly (exceeding CHUNK size)', () => {
      // The CHUNK size in bytesToBase64 is 0x8000 (32768)
      // So we make an array size 40000
      const size = 40000;
      const bytes = new Uint8Array(size);
      for (let i = 0; i < size; i++) {
        bytes[i] = i % 256; // repeating 0-255
      }

      const base64 = bytesToBase64(bytes);
      // Let's test if it converts back to the same bytes using base64ToBytes
      assert.deepStrictEqual(base64ToBytes(base64), bytes);
    })
  })
})

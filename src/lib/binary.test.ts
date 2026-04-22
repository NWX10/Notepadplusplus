import { test, describe } from 'node:test'
import assert from 'node:assert'
import { bytesToBase64, base64ToBytes, blobToBase64, fileToBase64 } from './binary.ts'

describe('binary.ts lib', () => {
  describe('bytesToBase64', () => {
    test('returns empty string for empty Uint8Array', () => {
      assert.strictEqual(bytesToBase64(new Uint8Array(0)), '')
    })

    test('returns correct base64 for small Uint8Array', () => {
      const bytes = new Uint8Array([72, 101, 108, 108, 111]) // "Hello"
      assert.strictEqual(bytesToBase64(bytes), 'SGVsbG8=')
    })

    test('returns correct base64 for large Uint8Array (> CHUNK)', () => {
      // CHUNK is 0x8000 = 32768. Let's make an array larger than that.
      const size = 35000
      const bytes = new Uint8Array(size)
      for (let i = 0; i < size; i++) {
        bytes[i] = i % 256
      }

      const result = bytesToBase64(bytes)

      // Verify correctness by converting back manually or with base64ToBytes
      const decodedBytes = base64ToBytes(result)
      assert.strictEqual(decodedBytes.length, size)
      for (let i = 0; i < size; i++) {
        assert.strictEqual(decodedBytes[i], bytes[i], `Mismatch at index ${i}`)
      }
    })
  })

  describe('base64ToBytes', () => {
    test('returns empty Uint8Array for empty string', () => {
      const bytes = base64ToBytes('')
      assert.strictEqual(bytes.length, 0)
    })

    test('returns correct Uint8Array for valid base64', () => {
      const base64 = 'SGVsbG8=' // "Hello"
      const bytes = base64ToBytes(base64)
      assert.strictEqual(bytes.length, 5)
      assert.strictEqual(bytes[0], 72)
      assert.strictEqual(bytes[1], 101)
      assert.strictEqual(bytes[2], 108)
      assert.strictEqual(bytes[3], 108)
      assert.strictEqual(bytes[4], 111)
    })
  })

  describe('blobToBase64', () => {
    test('returns correct base64 for Blob', async () => {
      const blob = new Blob([new Uint8Array([72, 101, 108, 108, 111])])
      const result = await blobToBase64(blob)
      assert.strictEqual(result, 'SGVsbG8=')
    })
  })

  describe('fileToBase64', () => {
    test('returns correct base64 for File', async () => {
      const file = new File([new Uint8Array([72, 101, 108, 108, 111])], 'hello.txt', { type: 'text/plain' })
      const result = await fileToBase64(file)
      assert.strictEqual(result, 'SGVsbG8=')
    })
  })
})

import { test, describe } from 'node:test'
import assert from 'node:assert'
import { plainTextWordCount, plainTextCharCount } from './wordCount.ts'

describe('wordCount.ts', () => {
  describe('plainTextWordCount', () => {
    test('returns 0 for falsy input', () => {
      assert.strictEqual(plainTextWordCount(null), 0)
      assert.strictEqual(plainTextWordCount(undefined), 0)
      assert.strictEqual(plainTextWordCount(''), 0)
    })

    test('counts words in a single text node paragraph', () => {
      const doc = {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [{ type: 'text', text: 'Hello world from Tiptap' }]
          }
        ]
      }
      assert.strictEqual(plainTextWordCount(doc), 4)
    })

    test('handles multiple text nodes in the same paragraph (e.g. formatting)', () => {
      const doc = {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [
              { type: 'text', text: 'He' },
              { type: 'text', text: 'llo w' },
              { type: 'text', text: 'orld' }
            ]
          }
        ]
      }
      assert.strictEqual(plainTextWordCount(doc), 2)
    })

    test('separates words across different blocks', () => {
      const doc = {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [{ type: 'text', text: 'Hello' }]
          },
          {
            type: 'paragraph',
            content: [{ type: 'text', text: 'world' }]
          }
        ]
      }
      assert.strictEqual(plainTextWordCount(doc), 2)
    })

    test('handles hardBreak nodes correctly', () => {
      const doc = {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [
              { type: 'text', text: 'Hello' },
              { type: 'hardBreak' },
              { type: 'text', text: 'world' }
            ]
          }
        ]
      }
      assert.strictEqual(plainTextWordCount(doc), 2)
    })

    test('ignores blocks with only whitespace', () => {
      const doc = {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [{ type: 'text', text: '   ' }]
          }
        ]
      }
      assert.strictEqual(plainTextWordCount(doc), 0)
    })

    test('counts unicode strings properly', () => {
      const doc = {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [{ type: 'text', text: 'مرحبا بك في العالم' }]
          }
        ]
      }
      assert.strictEqual(plainTextWordCount(doc), 4)
    })

    test('counts words with hyphens and apostrophes', () => {
      const doc = {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [{ type: 'text', text: "The twenty-first century's tech is well-known." }]
          }
        ]
      }
      assert.strictEqual(plainTextWordCount(doc), 6)
    })
  })

  describe('plainTextCharCount', () => {
    test('returns 0 for falsy values', () => {
      assert.strictEqual(plainTextCharCount(null), 0)
      assert.strictEqual(plainTextCharCount(undefined), 0)
      assert.strictEqual(plainTextCharCount(''), 0)
    })

    test('returns 0 for an empty document structure', () => {
      assert.strictEqual(plainTextCharCount({ type: 'doc', content: [] }), 0)
    })

    test('returns correct count for a single block node', () => {
      const doc = {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [{ type: 'text', text: 'Hello' }]
          }
        ]
      }
      assert.strictEqual(plainTextCharCount(doc), 5)
    })

    test('returns correct count for formatted text split across nodes in the same block', () => {
      const doc = {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [
              { type: 'text', text: 'hel' },
              { type: 'text', text: 'lo' }
            ]
          }
        ]
      }
      assert.strictEqual(plainTextCharCount(doc), 5)
    })

    test('returns correct count with space separating multiple block nodes', () => {
      const doc = {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [{ type: 'text', text: 'Hello' }]
          },
          {
            type: 'paragraph',
            content: [{ type: 'text', text: 'World' }]
          }
        ]
      }
      assert.strictEqual(plainTextCharCount(doc), 11)
    })

    test('returns correct count handling hardBreak', () => {
      const doc = {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [
              { type: 'text', text: 'Hello' },
              { type: 'hardBreak' },
              { type: 'text', text: 'World' }
            ]
          }
        ]
      }
      assert.strictEqual(plainTextCharCount(doc), 11)
    })

    test('ignores empty text nodes and empty blocks correctly', () => {
      const doc = {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [{ type: 'text', text: 'Hello' }]
          },
          {
            type: 'paragraph',
            content: []
          },
          {
            type: 'paragraph',
            content: [
              { type: 'text', text: '' },
              { type: 'text', text: 'World' }
            ]
          }
        ]
      }
      assert.strictEqual(plainTextCharCount(doc), 11)
    })
  })
})

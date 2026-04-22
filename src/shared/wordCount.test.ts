import { test, describe } from 'node:test'
import assert from 'node:assert'
import { plainTextCharCount } from './wordCount.ts'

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
          content: [{ text: 'Hello' }]
        }
      ]
    }
    assert.strictEqual(plainTextCharCount(doc), 5) // "Hello".length
  })

  test('returns correct count for formatted text split across nodes in the same block', () => {
    const doc = {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [{ text: 'hel' }, { text: 'lo' }]
        }
      ]
    }
    assert.strictEqual(plainTextCharCount(doc), 5) // "hello".length
  })

  test('returns correct count with space separating multiple block nodes', () => {
    const doc = {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [{ text: 'Hello' }]
        },
        {
          type: 'paragraph',
          content: [{ text: 'World' }]
        }
      ]
    }
    assert.strictEqual(plainTextCharCount(doc), 11) // "Hello World".length
  })

  test('returns correct count handling hardBreak', () => {
    const doc = {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [
            { text: 'Hello' },
            { type: 'hardBreak' },
            { text: 'World' }
          ]
        }
      ]
    }
    assert.strictEqual(plainTextCharCount(doc), 11) // "Hello World".length
  })

  test('ignores empty text nodes and empty blocks correctly', () => {
    const doc = {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [{ text: 'Hello' }]
        },
        {
          type: 'paragraph',
          content: [] // Empty block
        },
        {
          type: 'paragraph',
          content: [{ text: '' }, { text: 'World' }] // Empty text node
        }
      ]
    }
    // "Hello" and "World" blocks should be combined as "Hello World"
    assert.strictEqual(plainTextCharCount(doc), 11)
  })
})

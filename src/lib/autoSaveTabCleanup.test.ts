import { test, describe, mock } from 'node:test'
import assert from 'node:assert'
import { flushAndRemoveStaleTabSavers } from './autoSaveTabCleanup.ts'

describe('flushAndRemoveStaleTabSavers', () => {
  test('flushes and removes savers for tabs that are no longer live', () => {
    const flushed: string[] = []
    const savers = new Map([
      ['a', { flush: () => flushed.push('a') }],
      ['b', { flush: () => flushed.push('b') }]
    ])
    flushAndRemoveStaleTabSavers(savers, ['b'])
    assert.deepStrictEqual(flushed, ['a'])
    assert.strictEqual(savers.has('a'), false)
    assert.strictEqual(savers.has('b'), true)
  })

  test('does not flush savers that are still live', () => {
    const flush = mock.fn()
    const savers = new Map([['x', { flush }]])
    flushAndRemoveStaleTabSavers(savers, ['x'])
    assert.strictEqual(flush.mock.calls.length, 0)
    assert.strictEqual(savers.has('x'), true)
  })
})

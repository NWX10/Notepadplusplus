import { test, describe } from 'node:test'
import assert from 'node:assert'
import { isGrammarCheckEnabled } from './grammarService.ts'

describe('grammar service helpers', () => {
  test('runs grammar checks by default when settings are unavailable', () => {
    assert.strictEqual(isGrammarCheckEnabled(null), true)
  })

  test('honors disabled LanguageTool setting', () => {
    assert.strictEqual(isGrammarCheckEnabled({ languageToolEnabled: false }), false)
  })

  test('honors enabled LanguageTool setting', () => {
    assert.strictEqual(isGrammarCheckEnabled({ languageToolEnabled: true }), true)
  })
})

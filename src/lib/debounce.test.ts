import { test, describe, mock, afterEach } from 'node:test'
import assert from 'node:assert'
import { debounce } from './debounce.ts'

describe('debounce', () => {
  afterEach(() => {
    mock.timers.reset()
  })

  test('executes the function only once after wait time', () => {
    mock.timers.enable({ apis: ['setTimeout'] })
    let count = 0
    const fn = debounce(() => {
      count++
    }, 100)

    fn()
    fn()
    fn()

    assert.strictEqual(count, 0)

    mock.timers.tick(50)
    assert.strictEqual(count, 0)

    mock.timers.tick(50)
    assert.strictEqual(count, 1)
  })

  test('executes the function with the arguments of the most recent call', () => {
    mock.timers.enable({ apis: ['setTimeout'] })
    let lastCallArgs: [number, string] | null = null
    const fn = debounce((a: number, b: string) => {
      lastCallArgs = [a, b]
    }, 100)

    fn(1, 'a')
    fn(2, 'b')
    fn(3, 'c')

    mock.timers.tick(100)
    assert.deepStrictEqual(lastCallArgs, [3, 'c'])
  })

  test('cancel() prevents the execution if called before the wait time', () => {
    mock.timers.enable({ apis: ['setTimeout'] })
    let count = 0
    const fn = debounce(() => {
      count++
    }, 100)

    fn()
    fn.cancel()

    mock.timers.tick(100)
    assert.strictEqual(count, 0)
  })

  test('flush() executes the function immediately if a call is pending', () => {
    mock.timers.enable({ apis: ['setTimeout'] })
    let count = 0
    let lastCallArgs: [number] | null = null

    const fn = debounce((a: number) => {
      count++
      lastCallArgs = [a]
    }, 100)

    fn(42)

    // flush should immediately execute
    fn.flush()
    assert.strictEqual(count, 1)
    assert.deepStrictEqual(lastCallArgs, [42])

    // subsequent ticks shouldn't execute it again
    mock.timers.tick(100)
    assert.strictEqual(count, 1)
  })

  test('cancel() drops pending args while flush() runs them (autosave tab-close semantics)', () => {
    mock.timers.enable({ apis: ['setTimeout'] })
    let canceledRuns = 0
    let flushedRuns = 0
    const canceled = debounce(() => {
      canceledRuns++
    }, 1000)
    const flushed = debounce(() => {
      flushedRuns++
    }, 1000)

    canceled()
    flushed()

    canceled.cancel()
    flushed.flush()

    mock.timers.tick(1000)
    assert.strictEqual(canceledRuns, 0)
    assert.strictEqual(flushedRuns, 1)
  })

  test('flush() does nothing if no call is pending', () => {
    mock.timers.enable({ apis: ['setTimeout'] })
    let count = 0

    const fn = debounce(() => {
      count++
    }, 100)

    // flush without any preceding call
    fn.flush()
    assert.strictEqual(count, 0)

    // ensure timers tick doesn't trigger anything either
    mock.timers.tick(100)
    assert.strictEqual(count, 0)
  })
})

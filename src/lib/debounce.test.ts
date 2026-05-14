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

  test('cancel() alone drops pending work (call flush() first when persisting)', () => {
    mock.timers.enable({ apis: ['setTimeout'] })
    let last: number | null = null
    const fn = debounce((n: number) => {
      last = n
    }, 100)

    fn(7)
    fn.cancel()
    mock.timers.tick(100)
    assert.strictEqual(last, null)
  })

  test('flush() then cancel() runs once and does not fire again on tick', () => {
    mock.timers.enable({ apis: ['setTimeout'] })
    let runs = 0
    const fn = debounce(() => {
      runs++
    }, 100)

    fn()
    fn.flush()
    fn.cancel()
    mock.timers.tick(100)
    assert.strictEqual(runs, 1)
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

/** `false`: nothing pending. `true`: ran synchronously. `Promise`: async fn in flight (await to finish). */
export type DebounceFlushResult = false | true | Promise<void>

export function debounce<TArgs extends unknown[]>(
  fn: (...args: TArgs) => unknown,
  wait: number
): ((...args: TArgs) => void) & { cancel(): void; flush(): DebounceFlushResult } {
  let timer: ReturnType<typeof setTimeout> | null = null
  let lastArgs: TArgs | null = null

  const debounced = ((...args: TArgs) => {
    lastArgs = args
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => {
      timer = null
      if (lastArgs) fn(...lastArgs)
    }, wait)
  }) as ((...args: TArgs) => void) & { cancel(): void; flush(): DebounceFlushResult }

  debounced.cancel = (): void => {
    if (timer) clearTimeout(timer)
    timer = null
    lastArgs = null
  }
  debounced.flush = (): DebounceFlushResult => {
    if (!timer || !lastArgs) return false
    clearTimeout(timer)
    timer = null
    const args = lastArgs
    lastArgs = null
    const result = fn(...args)
    if (result != null && typeof (result as PromiseLike<unknown>).then === 'function') {
      return Promise.resolve(result as PromiseLike<unknown>).then(() => undefined)
    }
    return true
  }
  return debounced
}

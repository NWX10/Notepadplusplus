export function debounce<TArgs extends unknown[]>(
  fn: (...args: TArgs) => unknown,
  wait: number
): ((...args: TArgs) => void) & { cancel(): void; flush(): Promise<void> } {
  let timer: ReturnType<typeof setTimeout> | null = null
  let lastArgs: TArgs | null = null

  const debounced = ((...args: TArgs) => {
    lastArgs = args
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => {
      timer = null
      if (lastArgs) fn(...lastArgs)
    }, wait)
  }) as ((...args: TArgs) => void) & { cancel(): void; flush(): Promise<void> }

  debounced.cancel = (): void => {
    if (timer) clearTimeout(timer)
    timer = null
    lastArgs = null
  }
  debounced.flush = (): Promise<void> => {
    if (!timer || !lastArgs) return Promise.resolve()
    clearTimeout(timer)
    timer = null
    const args = lastArgs
    lastArgs = null
    try {
      const ret = fn(...args) as unknown
      if (ret != null && typeof (ret as PromiseLike<unknown>).then === 'function') {
        return Promise.resolve(ret).then(() => undefined)
      }
    } catch (err) {
      return Promise.reject(err)
    }
    return Promise.resolve()
  }
  return debounced
}

export function debounce<TArgs extends unknown[]>(
  fn: (...args: TArgs) => unknown,
  wait: number
): ((...args: TArgs) => void) & { cancel(): void; flush(): unknown } {
  let timer: ReturnType<typeof setTimeout> | null = null
  let lastArgs: TArgs | null = null

  const debounced = ((...args: TArgs) => {
    lastArgs = args
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => {
      timer = null
      if (lastArgs) fn(...lastArgs)
    }, wait)
  }) as ((...args: TArgs) => void) & { cancel(): void; flush(): unknown }

  debounced.cancel = (): void => {
    if (timer) clearTimeout(timer)
    timer = null
    lastArgs = null
  }
  debounced.flush = (): unknown => {
    if (timer && lastArgs) {
      clearTimeout(timer)
      timer = null
      const args = lastArgs
      lastArgs = null
      return fn(...args)
    }
  }
  return debounced
}

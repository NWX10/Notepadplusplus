export function debounce<TArgs extends unknown[]>(
  fn: (...args: TArgs) => unknown,
  wait: number
): ((...args: TArgs) => void) & { cancel(): void; flush(): void } {
  let timer: ReturnType<typeof setTimeout> | null = null
  let lastArgs: TArgs | null = null

  const debounced = ((...args: TArgs) => {
    lastArgs = args
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => {
      timer = null
      if (lastArgs) fn(...lastArgs)
    }, wait)
  }) as ((...args: TArgs) => void) & { cancel(): void; flush(): void }

  debounced.cancel = (): void => {
    if (timer) clearTimeout(timer)
    timer = null
    lastArgs = null
  }
  debounced.flush = (): void => {
    if (timer && lastArgs) {
      clearTimeout(timer)
      timer = null
      fn(...lastArgs)
      lastArgs = null
    }
  }
  return debounced
}

import { useEffect, useRef, useState } from 'react'

/**
 * Returns true once `open` has been true at least once.
 * Useful with `React.lazy` panels: we lazy-load the chunk on first open,
 * then keep the component mounted so it can run its exit animation when closed.
 */
export function useOnceOpened(open: boolean): boolean {
  const ever = useRef(false)
  const [shown, setShown] = useState(false)
  useEffect(() => {
    if (open && !ever.current) {
      ever.current = true
      setShown(true)
    }
  }, [open])
  return shown
}

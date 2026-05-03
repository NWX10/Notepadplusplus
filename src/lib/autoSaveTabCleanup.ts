import type { ScriptId } from '../shared/types.ts'

type Flushable = { flush(): void }

/**
 * When a tab is removed, any debounced save for that tab must run immediately;
 * cancelling would drop the last pending payload (data loss on close).
 */
export function flushAndRemoveStaleTabSavers(
  saverMap: Map<ScriptId, Flushable>,
  liveTabIds: readonly ScriptId[]
): void {
  const live = new Set(liveTabIds)
  for (const id of Array.from(saverMap.keys())) {
    if (!live.has(id)) {
      saverMap.get(id)?.flush()
      saverMap.delete(id)
    }
  }
}

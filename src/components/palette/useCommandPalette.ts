import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "@/store/toasts";
import type { PaletteItem } from "./CommandPalette";

function score(item: PaletteItem, query: string): number {
  if (!query.trim()) return 1;
  const q = query.toLowerCase();
  const hay = (
    item.label +
    " " +
    (item.description ?? "") +
    " " +
    (item.keywords ?? "")
  ).toLowerCase();
  if (hay.includes(q)) {
    let s = 1;
    if (item.label.toLowerCase().startsWith(q)) s += 5;
    else if (item.label.toLowerCase().includes(q)) s += 2;
    return s;
  }
  let qi = 0;
  for (const ch of hay) {
    if (qi >= q.length) break;
    if (ch === q[qi]) qi++;
  }
  return qi === q.length ? 0.4 : 0;
}

export function useCommandPalette(
  open: boolean,
  onClose: () => void,
  items: PaletteItem[],
) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActive(0);
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  const filtered = useMemo(() => {
    return items
      .map((it) => ({ it, s: score(it, query) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .map((x) => x.it);
  }, [items, query]);

  const grouped = useMemo(() => {
    const map = new Map<string, PaletteItem[]>();
    for (const it of filtered) {
      const g = it.group ?? "General";
      if (!map.has(g)) map.set(g, []);
      map.get(g)!.push(it);
    }
    return Array.from(map.entries());
  }, [filtered]);

  useEffect(() => {
    if (active >= filtered.length) setActive(0);
  }, [filtered, active]);

  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>(
      `[data-idx="${active}"]`,
    );
    el?.scrollIntoView({ block: "nearest" });
  }, [active]);

  function onKey(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(filtered.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const item = filtered[active];
      if (item) {
        onClose();
        runItem(item);
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    }
  }

  function runItem(item: PaletteItem): void {
    try {
      const result = item.perform();
      if (result && typeof (result as Promise<void>).catch === "function") {
        (result as Promise<void>).catch((err) => {
          const message = err instanceof Error ? err.message : "Action failed";
          toast.error(item.label, message);
        });
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Action failed";
      toast.error(item.label, message);
    }
  }

  return {
    query,
    setQuery,
    active,
    setActive,
    inputRef,
    listRef,
    filtered,
    grouped,
    onKey,
    runItem,
  };
}
